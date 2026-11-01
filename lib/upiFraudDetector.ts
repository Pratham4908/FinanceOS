export interface UpiScanResult {
  vpa: string;
  threatLevel: "safe" | "caution" | "critical";
  threatScore: number; // 0 to 100
  matchedFlags: string[];
  isCollectRequestTrap: boolean;
  isFakeAuthorityOrKyc: boolean;
  recommendation: string;
}

// Suspicious keywords in handles
const FAKE_KYC_PATTERNS = [
  /kyc/i,
  /refund/i,
  /cashback.*help/i,
  /lottery/i,
  /reward.*claim/i,
  /unblock/i,
  /customer.*care/i,
  /helpline/i,
];

// Legitimate bank & provider suffixes in India
export const VERIFIED_UPI_HANDLES = [
  "@oksbi",
  "@okhdfcbank",
  "@okicici",
  "@okaxis",
  "@ybl",
  "@ibl",
  "@axl",
  "@paytm",
  "@upi",
  "@apl",
];

/**
 * Evaluates a VPA (Virtual Payment Address) or UPI URI (upi://pay?...) for fraud risk.
 */
export function scanUpiSafety(input: string): UpiScanResult {
  const cleanInput = input.trim().toLowerCase();
  let vpa = cleanInput;

  // Extract pa= if input is a UPI URI
  if (cleanInput.startsWith("upi://")) {
    const match = cleanInput.match(/[?&]pa=([^&]+)/);
    if (match && match[1]) {
      vpa = decodeURIComponent(match[1]);
    }
  }

  const matchedFlags: string[] = [];
  let threatScore = 5; // base nominal safe
  let isFakeAuthorityOrKyc = false;
  let isCollectRequestTrap = false;

  // Check for Collect Request keyword or sign
  if (cleanInput.includes("collect") || cleanInput.includes("receive") || cleanInput.includes("pin to receive")) {
    isCollectRequestTrap = true;
    threatScore += 70;
    matchedFlags.push("POTENTIAL PIN TRAP: Entering your UPI PIN will DEBIT money, never receive money.");
  }

  // Check for KYC / Refund / Helpline phishing
  for (const pattern of FAKE_KYC_PATTERNS) {
    if (pattern.test(vpa)) {
      isFakeAuthorityOrKyc = true;
      threatScore += 60;
      matchedFlags.push(`Suspicious keyword '${pattern.source.replace(/\\/g, "").replace(/\//g, "")}' detected in payment handle.`);
      break;
    }
  }

  // Check for digits or phone numbers mimicking bank names (e.g. sbi9832712@upi)
  if (/sbi\d+|hdfc\d+|icici\d+|axis\d+|paytm\d+/.test(vpa)) {
    threatScore += 30;
    matchedFlags.push("Possible impersonation of a banking institution combined with unverified mobile numbers.");
  }

  // Verify structure (must contain exactly one '@')
  const atParts = vpa.split("@");
  if (atParts.length !== 2 || !atParts[0] || !atParts[1]) {
    threatScore += 25;
    matchedFlags.push("Malformed or non-standard UPI address structure.");
  }

  threatScore = Math.min(100, Math.max(0, threatScore));

  let threatLevel: "safe" | "caution" | "critical" = "safe";
  let recommendation = "VPA looks standard. Verify beneficiary name in your UPI app before completing payment.";

  if (threatScore >= 60) {
    threatLevel = "critical";
    recommendation = "HIGH FRAUD ALERT: Do not send money or enter your UPI PIN. This handle exhibits known cybercrime patterns.";
  } else if (threatScore >= 30) {
    threatLevel = "caution";
    recommendation = "CAUTION: Unverified merchant characteristics. Confirm identity with the payee directly before transfer.";
  }

  return {
    vpa,
    threatLevel,
    threatScore,
    matchedFlags,
    isCollectRequestTrap,
    isFakeAuthorityOrKyc,
    recommendation,
  };
}
