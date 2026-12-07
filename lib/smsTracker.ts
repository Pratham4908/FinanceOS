import * as Clipboard from "expo-clipboard";
import { Account, Transaction } from "./types";
import { createId } from "./id";
import { useFinanceStore } from "./store";

export interface ParsedSMSAlert {
  id: string;
  sender?: string;
  bankName?: string;
  amount: number;
  type: "income" | "expense";
  merchant: string;
  category: string;
  accountTail?: string;
  matchedAccountId?: string;
  paymentMethod: string;
  referenceNo?: string;
  externalId?: string;
  captureId?: string;
  date: string;
  rawText: string;
  isDuplicate?: boolean;
}

export interface BankSMSPreset {
  bank: string;
  sender: string;
  text: string;
  expectedAmount: number;
  type: "expense" | "income";
}

export function resolveSmsImportAccount(
  accounts: Account[],
  alert: Pick<ParsedSMSAlert, "accountTail" | "matchedAccountId" | "bankName">,
  targetAccountId?: string
): Account {
  const matched = alert.matchedAccountId
    ? accounts.find((account) => account.id === alert.matchedAccountId)
    : undefined;
  if (matched) return matched;

  const target = targetAccountId
    ? accounts.find((account) => account.id === targetAccountId)
    : undefined;

  const tailMatches = alert.accountTail
    ? accounts.filter((account) =>
        account.name.includes(alert.accountTail!) ||
        (account as Account & { accountNumber?: string }).accountNumber?.endsWith(alert.accountTail!)
      )
    : [];
  if (tailMatches.length === 1) return tailMatches[0];
  if (tailMatches.length > 1) {
    if (target && tailMatches.some((account) => account.id === target.id)) return target;
    throw new Error("This message matches more than one account. Choose the intended account before importing.");
  }

  if (target) return target;

  if (accounts.length === 0) throw new Error("Add an account before importing this message.");
  throw new Error("Choose the account for this message before importing it.");
}

export const SAMPLE_INDIAN_SMS_PRESETS: BankSMSPreset[] = [
  {
    bank: "HDFC Bank",
    sender: "HDFCBK",
    text: "Dear Customer, Rs. 650.00 debited from A/C **4821 to SWIGGY on 21-Oct-26 via UPI. Ref 4291802912. Avail Bal: Rs 45,200.00.",
    expectedAmount: 650,
    type: "expense",
  },
  {
    bank: "State Bank of India",
    sender: "SBIINB",
    text: "Your A/c **1920 credited by INR 1,45,000.00 on 20-Oct-26 by NEFT/ACME GLOBAL TECH CORP. Available Bal: Rs 2,10,400.00.",
    expectedAmount: 145000,
    type: "income",
  },
  {
    bank: "HDFC Bank (Credit Card)",
    sender: "HDFCBK",
    text: "Txn Alert: INR 3,249.00 spent on your HDFC Bank Card ending 9012 at AMAZON INDIA on 19-Oct-26. Avail Limit: Rs 1,96,751.00.",
    expectedAmount: 3249,
    type: "expense",
  },
  {
    bank: "ICICI Bank",
    sender: "ICICIB",
    text: "ICICI Bank Alert: Rs 15,000.00 debited from A/c **5678 on 15-Oct-26 for SIP debit BSE STAR MF. Ref 901284.",
    expectedAmount: 15000,
    type: "expense",
  },
  {
    bank: "Kotak Mahindra Bank",
    sender: "KOTAKB",
    text: "Kotak Bank Alert: Rs. 380.00 debited from A/c **3312 on 18-Oct-26 towards UBER INDIA. Ref: 80921.",
    expectedAmount: 380,
    type: "expense",
  },
  {
    bank: "Axis Bank",
    sender: "AXISBK",
    text: "Axis Bank: Rs 2,400.00 paid towards TATA POWER ELECTRICITY from A/C 4264 on 22-Oct-26. UPI Ref: AX4910281.",
    expectedAmount: 2400,
    type: "expense",
  },
  {
    bank: "Google Pay / PhonePe UPI",
    sender: "UPI_ALERT",
    text: "Paid Rs 520.00 to ZOMATO via UPI on 21-Oct-26. UPI Ref 4291084201. A/C ending 4821.",
    expectedAmount: 520,
    type: "expense",
  },
  {
    bank: "Paytm Payments Bank",
    sender: "PAYTM",
    text: "Received Rs. 2,500.00 in your Paytm Wallet from ROHIT VERMA on 24-Oct-26 via UPI. Ref 9012831.",
    expectedAmount: 2500,
    type: "income",
  },
];

export const SAMPLE_INDIAN_SMS_ALERTS: string[] = SAMPLE_INDIAN_SMS_PRESETS.map((p) => p.text);

let lastProcessedClipboard = "";

/**
 * Intelligent categorization and merchant extraction for Indian bank narrations and SMS
 */
export function classifyIndianNarration(narration: string): {
  cleanMerchant: string;
  category: string;
  paymentMethod: string;
} {
  const text = (narration || "").trim();
  const lower = text.toLowerCase();

  let paymentMethod = "Bank Transfer";
  if (lower.includes("upi/")) paymentMethod = "UPI";
  else if (lower.includes("pos ") || lower.includes("ecom") || lower.includes("card")) paymentMethod = "Debit Card";
  else if (lower.includes("neft")) paymentMethod = "NEFT";
  else if (lower.includes("imps")) paymentMethod = "IMPS";
  else if (lower.includes("atm ") || lower.includes("cash wdl")) paymentMethod = "Cash";
  else if (lower.includes("nach") || lower.includes("ach/")) paymentMethod = "Auto-Debit / NACH";

  // Food & Dining & Groceries
  if (lower.includes("swiggy")) return { cleanMerchant: "Swiggy", category: "Food", paymentMethod };
  if (lower.includes("zomato")) return { cleanMerchant: "Zomato", category: "Food", paymentMethod };
  if (lower.includes("blinkit") || lower.includes("zepto") || lower.includes("bigbasket") || lower.includes("instamart") || lower.includes("dmart") || lower.includes("dunzo")) {
    return { cleanMerchant: "Groceries & Delivery", category: "Food", paymentMethod };
  }
  if (lower.includes("starbucks") || lower.includes("cafe coffee day") || lower.includes("mcdonald") || lower.includes("burger king") || lower.includes("domino") || lower.includes("kfc") || lower.includes("pizza hut")) {
    return { cleanMerchant: "Cafe & Dining", category: "Food", paymentMethod };
  }

  // Shopping & E-Commerce
  if (lower.includes("amazon")) return { cleanMerchant: "Amazon India", category: "Shopping", paymentMethod };
  if (lower.includes("flipkart")) return { cleanMerchant: "Flipkart", category: "Shopping", paymentMethod };
  if (lower.includes("myntra") || lower.includes("ajio") || lower.includes("zara") || lower.includes("nykaa") || lower.includes("meesho")) {
    return { cleanMerchant: "Fashion & Retail", category: "Shopping", paymentMethod };
  }

  // Travel & Commute
  if (lower.includes("uber")) return { cleanMerchant: "Uber", category: "Transport", paymentMethod };
  if (lower.includes("ola cabs") || lower.includes("olacabs") || lower.includes("rapido") || lower.includes("namma yatri")) {
    return { cleanMerchant: "Cab & Ride", category: "Transport", paymentMethod };
  }
  if (lower.includes("metro") || lower.includes("dmrc") || lower.includes("bmtc") || lower.includes("petrol") || lower.includes("indianoil") || lower.includes("bpcl") || lower.includes("hpcl") || lower.includes("shell")) {
    return { cleanMerchant: "Transit & Fuel", category: "Transport", paymentMethod };
  }
  if (lower.includes("makemytrip") || lower.includes("irctc") || lower.includes("indigo") || lower.includes("ixigo") || lower.includes("goibibo") || lower.includes("air india")) {
    return { cleanMerchant: "Travel & Transit", category: "Travel", paymentMethod };
  }

  // Utilities & Bills
  if (lower.includes("airtel") || lower.includes("jio") || lower.includes("vi telecom") || lower.includes("bsnl") || lower.includes("act fibernet")) {
    return { cleanMerchant: "Telecom & Internet", category: "Bills", paymentMethod };
  }
  if (lower.includes("electricity") || lower.includes("bescom") || lower.includes("msedcl") || lower.includes("tata power") || lower.includes("adani") || lower.includes("bses") || lower.includes("fastag")) {
    return { cleanMerchant: "Electricity Bill", category: "Bills", paymentMethod };
  }
  if (lower.includes("bbps") || lower.includes("billpay")) {
    return { cleanMerchant: "Utility BillPay", category: "Bills", paymentMethod };
  }

  // Healthcare
  if (lower.includes("apollo") || lower.includes("pharmeasy") || lower.includes("1mg") || lower.includes("netmeds") || lower.includes("hospital") || lower.includes("clinic") || lower.includes("pharmacy")) {
    return { cleanMerchant: "Pharmacy & Health", category: "Healthcare", paymentMethod };
  }

  // Rent & Housing
  if (lower.includes("nobroker") || lower.includes("mygate") || /\brent\b/i.test(lower)) {
    return { cleanMerchant: "Rent & Housing", category: "Rent", paymentMethod };
  }

  // Investments & SIPs
  if (lower.includes("zerodha") || lower.includes("groww") || lower.includes("angel one") || lower.includes("upstox") || lower.includes("kuvera")) {
    return { cleanMerchant: "Brokerage Funds", category: "Investments", paymentMethod };
  }
  if (lower.includes("bse star") || lower.includes("nsdl") || lower.includes("cdsl") || lower.includes("mutual fund") || lower.includes("mf ")) {
    return { cleanMerchant: "Mutual Fund Investment", category: "Investments", paymentMethod };
  }

  // Salary & Incomes
  if (lower.includes("salary") || lower.includes("sal cr") || lower.includes("payroll")) {
    return { cleanMerchant: "Company Payroll", category: "Salary", paymentMethod };
  }

  // Entertainment & Subscriptions
  if (lower.includes("netflix")) return { cleanMerchant: "Netflix", category: "Subscriptions", paymentMethod };
  if (lower.includes("spotify")) return { cleanMerchant: "Spotify", category: "Subscriptions", paymentMethod };
  if (lower.includes("hotstar") || lower.includes("prime video") || lower.includes("apple.com") || lower.includes("youtube")) {
    return { cleanMerchant: "Digital Subscription", category: "Subscriptions", paymentMethod };
  }
  if (lower.includes("bookmyshow") || lower.includes("pvr") || lower.includes("inox")) {
    return { cleanMerchant: "Movies & Events", category: "Entertainment", paymentMethod };
  }

  // Loans & EMIs
  if (lower.includes("emi ") || lower.includes("loan debit") || lower.includes("home loan") || lower.includes("car loan")) {
    return { cleanMerchant: "Loan EMI", category: "Loans & EMI", paymentMethod };
  }

  // Clean raw UPI narration e.g. "UPI/421980/DR/john@okaxis/Payment" or "UPI-SWIGGY-123456"
  if (text.startsWith("UPI/") || text.startsWith("upi/")) {
    const parts = text.split("/");
    if (parts.length >= 4) {
      const vpa = parts[3];
      return { cleanMerchant: vpa, category: "Other", paymentMethod: "UPI" };
    }
  }
  if (/^upi[-:]/i.test(text)) {
    const parts = text.split(/[-:\/]+/).filter((part) => part && !/^upi$/i.test(part) && !/^\d{5,}$/.test(part));
    if (parts[0]) {
      return { cleanMerchant: parts[0].trim().substring(0, 32), category: "Other", paymentMethod: "UPI" };
    }
  }

  // Generic fallback: first 32 chars clean
  const clean = text.replace(/[^a-zA-Z0-9\s\.\&\@-]/g, " ").replace(/\s+/g, " ").trim().substring(0, 32);
  return { cleanMerchant: clean || "General Transaction", category: "Other", paymentMethod };
}

const NON_COMPLETED_OR_PROMOTIONAL_MESSAGE = /\b(?:otp|one[\s-]?time password|verification code|payment request|request money|payment due|minimum due|due date|reminder|failed|declined|pending|initiated|processing|scheduled|upcoming|will be (?:debited|credited|received|paid|sent|transferred)|not (?:debited|credited|completed|successful)|unsuccessful(?:ly)?|unable to|could not|offer|discount|coupon|promotion|promo code|claim now|apply now|pre[\s-]?approved|reward points|referral|refer a friend|invite friends?|gift voucher|voucher|prize|scratch card|spin and win|save up to|limited time)\b/i;

/** Require evidence that money actually moved; requests, offers, and pending payments stay out of the ledger. */
export function isCompletedFinancialTransactionMessage(text: string): boolean {
  const raw = (text || "").trim();
  if (raw.length < 10 || NON_COMPLETED_OR_PROMOTIONAL_MESSAGE.test(raw)) return false;

  return (
    /\b(?:debited|credited|withdrawn|deposited|spent|received|refunded)\b/i.test(raw) ||
    /\b(?:transaction|payment|purchase)\b.{0,80}\b(?:successful|completed|processed)\b/i.test(raw) ||
    /\b(?:successfully\s+paid|paid\b.{0,80}\b(?:to|towards|via|using))\b/i.test(raw) ||
    /\b(?:sent|transferred)\b.{0,80}\b(?:from|to|via|using)\b/i.test(raw)
  );
}

/**
 * Parses an Indian transactional banking SMS
 */
export function parseFinancialSMS(
  text: string,
  sender: string = "BANK_ALERT",
  metadata?: { id?: string; postedAt?: number }
): ParsedSMSAlert | null {
  if (!text || text.trim().length < 10) return null;

  const raw = text.trim();
  const lower = raw.toLowerCase();

  if (!isCompletedFinancialTransactionMessage(raw)) return null;

  const directions = Array.from(raw.matchAll(/\b(debited|credited|spent|paid|withdrawn|received|deposited|refunded|sent|purchased)\b/gi)).map((match) => ({
    word: match[0].toLowerCase(),
    index: match.index || 0,
  }));
  if (
    directions.length === 0 &&
    /\b(?:transaction|payment|purchase)\b.{0,80}\b(?:successful|completed|processed)\b/i.test(raw)
  ) {
    const paymentIndex = raw.search(/\b(?:transaction|payment|purchase)\b/i);
    directions.push({ word: "paid", index: Math.max(0, paymentIndex) });
  }
  if (directions.length === 0) return null;

  const currencyMoneyMatches = Array.from(raw.matchAll(/(?:(?:rs\.?|inr|₹)\s*(\d[\d,]*(?:\.\d{1,2})?)|(\d[\d,]*(?:\.\d{1,2})?)\s*(?:rs\.?|inr|₹))/gi));
  const bareVerbMoneyMatches = currencyMoneyMatches.length === 0
    ? Array.from(raw.matchAll(/\b(?:debited|credited|spent|paid|withdrawn|received|deposited|refunded|transferred)\s+(?:by|for|of|with)?\s*(\d[\d,]*(?:\.\d{1,2})?)\b/gi))
    : [];
  const moneyMatches = currencyMoneyMatches.length > 0 ? currencyMoneyMatches : bareVerbMoneyMatches;
  if (moneyMatches.length === 0) return null;

  // Prefer the amount closest to a transaction verb. Balance and credit-limit figures are ignored.
  const amountCandidates = moneyMatches.map((match) => {
    const amountText = match[1] || match[2] || "";
    const amountIndex = match.index || 0;
    const amountEnd = amountIndex + match[0].length;
    const nearestDirection = directions.reduce((best, direction) => {
      const directionEnd = direction.index + direction.word.length;
      const distance = direction.index >= amountEnd
        ? direction.index - amountEnd
        : directionEnd <= amountIndex
          ? amountIndex - directionEnd
          : 0;
      return distance < best.distance ? { direction, distance } : best;
    }, { direction: directions[0], distance: Number.POSITIVE_INFINITY });
    const beforeAmount = raw.slice(Math.max(0, amountIndex - 40), amountIndex);
    const isBalanceOrLimit = /\b(?:available\s+|avl\.?\s+)?(?:balance|bal|limit|lmt)\s*[:=\-]?\s*$/i.test(beforeAmount);
    return {
      amount: Number(amountText.replace(/,/g, "")),
      direction: nearestDirection.direction,
      score: nearestDirection.distance + (isBalanceOrLimit ? 10_000 : 0),
    };
  }).filter((candidate) => Number.isFinite(candidate.amount) && candidate.amount > 0);
  const selectedAmount = amountCandidates.sort((a, b) => a.score - b.score)[0];
  if (!selectedAmount || selectedAmount.score >= 500) return null;

  const isCredit = /^(credited|received|deposited|refunded)$/.test(selectedAmount.direction.word);
  const amount = selectedAmount.amount;
  const type: "income" | "expense" = isCredit ? "income" : "expense";

  // Account Tail: e.g. A/C **4821, Card ending 9012, A/C X1920, A/C 4264
  const accMatch = raw.match(/(?:a\/c|card|acct|acc|account)(?:\s*(?:no\.?|ending)?\s*[\*Xx]*(\d{3,4}))/i);
  const accountTail = accMatch ? accMatch[1] : undefined;

  // Reference / UTR / UPI Ref
  const refMatch = raw.match(/(?:upi\s*(?:ref(?:\s*no\.?)?|id|txn)?\s*[:=\-]?\s*([A-Za-z0-9]{5,})|ref(?:\s*no\.?|\s*#|\s*:|\s*=)?\s*([A-Za-z0-9]{5,})|utr(?:\s*no\.?|\s*:)?\s*([A-Za-z0-9]{5,})|rrn\s*[:=\-]?\s*([A-Za-z0-9]{5,})|txn\s*id\s*[:=\-]?\s*([A-Za-z0-9]{5,}))/i);
  const referenceNo = refMatch ? (refMatch[1] || refMatch[2] || refMatch[3] || refMatch[4] || refMatch[5]) : undefined;

  // Payment method
  let paymentMethod = "Bank Transfer";
  if (lower.includes("upi") || lower.includes("gpay") || lower.includes("phonepe") || lower.includes("paytm") || lower.includes("bhim")) paymentMethod = "UPI";
  else if (lower.includes("card")) paymentMethod = "Credit/Debit Card";
  else if (lower.includes("neft")) paymentMethod = "NEFT";
  else if (lower.includes("imps")) paymentMethod = "IMPS";
  else if (lower.includes("rtgs")) paymentMethod = "RTGS";
  else if (lower.includes("atm")) paymentMethod = "ATM Cash";
  else if (lower.includes("wallet")) paymentMethod = "Wallet";

  // Bank or payment-app name detection from sender or text
  let bankName = "Bank Alert";
  const senderUpper = (sender || "").toUpperCase();
  if (senderUpper.includes("HDFC") || lower.includes("hdfc")) bankName = "HDFC Bank";
  else if (senderUpper.includes("SBI") || lower.includes("sbi") || lower.includes("state bank")) bankName = "State Bank of India";
  else if (senderUpper.includes("ICICI") || lower.includes("icici")) bankName = "ICICI Bank";
  else if (senderUpper.includes("AXIS") || lower.includes("axis")) bankName = "Axis Bank";
  else if (senderUpper.includes("KOTAK") || lower.includes("kotak")) bankName = "Kotak Mahindra Bank";
  else if (senderUpper.includes("PNB") || lower.includes("punjab national")) bankName = "Punjab National Bank";
  else if (senderUpper.includes("BOB") || lower.includes("baroda")) bankName = "Bank of Baroda";
  else if (senderUpper.includes("CANARA") || lower.includes("canara")) bankName = "Canara Bank";
  else if (senderUpper.includes("INDUS") || lower.includes("indusind")) bankName = "IndusInd Bank";
  else if (senderUpper.includes("IDFC") || lower.includes("idfc")) bankName = "IDFC FIRST Bank";
  else if (senderUpper.includes("YES") || lower.includes("yes bank")) bankName = "Yes Bank";
  else if (senderUpper.includes("FEDERAL") || lower.includes("federal bank")) bankName = "Federal Bank";
  else if (senderUpper.includes("UNION") || lower.includes("union bank")) bankName = "Union Bank of India";
  else if (senderUpper.includes("PAYTM") || lower.includes("paytm")) bankName = "Paytm Payments Bank";
  else if (senderUpper.includes("PHONEPE") || lower.includes("phonepe")) bankName = "PhonePe UPI";
  else if (senderUpper.includes("GPAY") || senderUpper.includes("GOOGLE PAY") || lower.includes("gpay") || lower.includes("google pay")) bankName = "Google Pay";
  else if (senderUpper.includes("AMAZON") || lower.includes("amazon pay")) bankName = "Amazon Pay";
  else if (senderUpper.includes("CRED") || lower.includes("cred")) bankName = "CRED";

  // Merchant / Beneficiary extraction
  const isAccountWord = (value: string) => /^(?:a\/c|acct|account|your|my|bank|card|wallet|upi|xx+|\*+|\d+)$/i.test(value.trim());
  let rawMerchant = "";
  const candidateMatchers: Array<RegExpMatchArray | null> = [
    raw.match(/\b(?:trf\s+to|paid\s+to|spent\s+at|purchase\s+at|to|towards|at)\s+([A-Za-z0-9][A-Za-z0-9\s\.\&\@\-\_\/]{1,50}?)(?=\s+(?:on|via|ref(?:no)?|using|from|for\s+upi)\b|\s*;|\.|,|$)/i),
    raw.match(/;\s*([A-Za-z0-9][A-Za-z0-9\s\.\&\@\-\_]{1,45}?)\s+(?:credited|debited)\b/i),
    raw.match(/\binfo\s*[:\-]\s*([A-Za-z0-9][A-Za-z0-9\s\.\&\@\-\_\/]{1,50}?)(?=\s+(?:on|avl|avail|ref(?:no)?)\b|\.|,|$)/i),
    raw.match(/\bby\s+(?:NEFT\/|IMPS\/|RTGS\/|UPI\/)?([A-Za-z][A-Za-z0-9\s\.\&\@\-]{1,55}?)(?=\s+(?:on|ref(?:no)?|available|avl)\b|\.|,|$)/i),
    raw.match(/\bfrom\s+(?!(?:a\/c|acct|account|your|my|bank|card|xx|\*|\d))([A-Za-z][A-Za-z0-9\s\.\&\@\-]{1,45}?)(?=\s+(?:on|via|ref(?:no)?)\b|\.|,|$)/i),
  ];
  for (const candidate of candidateMatchers) {
    if (candidate?.[1] && !isAccountWord(candidate[1])) {
      rawMerchant = candidate[1].trim();
      break;
    }
  }
  if (!rawMerchant && sender && !/^(?:BANK_ALERT|UPI|UPI_ALERT|[A-Z]{2,8}|HDFC.*|SBI.*|ICICI.*|AXIS.*|KOTAK.*|PAYTM|PHONEPE|GOOGLE\s*PAY|GPAY)$/i.test(sender.trim())) {
    rawMerchant = sender.trim();
  }
  if (!rawMerchant) {
    rawMerchant = isCredit ? "Direct Credit / Salary" : "Merchant";
  }

  const { cleanMerchant, category } = classifyIndianNarration(rawMerchant);

  // Date extraction: "21-Oct-26", "20-10-2026", "24/10/26", "2026-10-21", or "02Dec26"
  let parsedDate = metadata?.postedAt ? new Date(metadata.postedAt).toISOString() : new Date().toISOString();
  const months: Record<string, number> = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
  const isoMatch = raw.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
  const compactMatch = raw.match(/\b(\d{1,2})(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)(\d{2,4})\b/i);
  const sepMatch = raw.match(/(?:on\s+)?(\d{1,2})[-\/](Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec|\d{1,2})[-\/](\d{2,4})/i);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]);
    const day = Number(isoMatch[3]);
    const date = new Date(Date.UTC(year, month - 1, day, 12));
    if (date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day) {
      parsedDate = date.toISOString();
    }
  } else if (sepMatch) {
    const day = Number(sepMatch[1]);
    const month = Number.isNaN(Number(sepMatch[2])) ? months[sepMatch[2].toLowerCase()] : Number(sepMatch[2]);
    let year = Number(sepMatch[3]);
    if (year < 100) year += year >= 70 ? 1900 : 2000;
    const date = new Date(Date.UTC(year, month - 1, day, 12));
    if (date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day) {
      parsedDate = date.toISOString();
    }
  } else if (compactMatch) {
    const day = Number(compactMatch[1]);
    const month = months[compactMatch[2].toLowerCase()];
    let year = Number(compactMatch[3]);
    if (year < 100) year += year >= 70 ? 1900 : 2000;
    const date = new Date(Date.UTC(year, month - 1, day, 12));
    if (date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day) {
      parsedDate = date.toISOString();
    }
  }

  // Check if account tail matches an existing account
  const store = useFinanceStore.getState();
  const matchedAccounts = store.accounts.filter(
    (a) => accountTail && (a.name.includes(accountTail) || (a as any).accountNumber?.endsWith(accountTail))
  );
  const matchedAcc = matchedAccounts.length === 1 ? matchedAccounts[0] : undefined;

  const normalizedMessage = raw.toLowerCase().replace(/\s+/g, " ").trim();
  const fingerprint = normalizedMessage
    .split("")
    .reduce((hash, character) => Math.imul(hash ^ character.charCodeAt(0), 16777619) >>> 0, 2166136261)
    .toString(16)
    .padStart(8, "0");
  const externalId = referenceNo
    ? `finance-reference:${referenceNo.toLowerCase()}`
    : `finance-alert:${fingerprint}`;
  const isDuplicate = store.transactions.some(
    (transaction) => transaction.externalId === externalId ||
      (referenceNo && (
        transaction.externalId === referenceNo ||
        transaction.externalId === `finance-reference:${referenceNo.toLowerCase()}` ||
        transaction.externalId?.toLowerCase().endsWith(`:${referenceNo.toLowerCase()}`)
      ))
  );

  return {
    id: metadata?.id ? `finance-notification:${metadata.id}` : externalId,
    sender,
    bankName,
    amount,
    type,
    merchant: cleanMerchant,
    category,
    accountTail,
    matchedAccountId: matchedAcc?.id,
    paymentMethod,
    referenceNo,
    externalId,
    captureId: metadata?.id,
    date: parsedDate,
    rawText: raw,
    isDuplicate,
  };
}

/**
 * Splits multiple SMS messages (pasted in batch, line by line or double newline)
 */
export function parseMultipleSMS(rawBulkText: string): ParsedSMSAlert[] {
  if (!rawBulkText) return [];
  // Split on double newlines or lines containing transactional keywords
  const chunks = rawBulkText.split(/\n\s*\n+/);
  const results: ParsedSMSAlert[] = [];

  for (const chunk of chunks) {
    const trimmed = chunk.trim();
    if (trimmed.length > 15) {
      const lines = trimmed.split(/\r?\n/).map((line) => line.trim()).filter((line) => line.length > 15);
      const candidates = lines.length > 1 ? lines : [trimmed];
      const beforeCount = results.length;
      for (const candidate of candidates) {
        const parsed = parseFinancialSMS(candidate);
        if (parsed && !results.some((item) => item.externalId === parsed.externalId)) results.push(parsed);
      }
      // If a wrapped single message was split across lines, fall back to parsing it as a whole.
      if (results.length === beforeCount && candidates.length > 1) {
        const parsed = parseFinancialSMS(trimmed);
        if (parsed && !results.some((item) => item.externalId === parsed.externalId)) results.push(parsed);
      }
    }
  }

  return results;
}

/**
 * Checks system clipboard for financial SMS and parses it
 */
export async function checkClipboardForFinancialSMS(): Promise<ParsedSMSAlert | null> {
  try {
    const hasString = await Clipboard.hasStringAsync();
    if (!hasString) return null;

    const text = await Clipboard.getStringAsync();
    if (!text || text.trim() === lastProcessedClipboard) return null;

    const parsed = parseFinancialSMS(text);
    if (parsed) {
      lastProcessedClipboard = text.trim();
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Resets the last processed clipboard cache
 */
export function resetClipboardCache(): void {
  lastProcessedClipboard = "";
}

/**
 * Imports a single parsed SMS alert into store and cloud ledger
 */
export async function importParsedSMSAlert(
  alert: ParsedSMSAlert,
  targetAccountId?: string
): Promise<{ success: boolean; transactionId: string; isDuplicate?: boolean }> {
  const store = useFinanceStore.getState();

  // Prevent duplicate insertion
  if (alert.isDuplicate || store.transactions.some((t) =>
    t.externalId === alert.externalId ||
    Boolean(alert.referenceNo && (
      t.externalId === alert.referenceNo ||
      t.externalId === `finance-reference:${alert.referenceNo.toLowerCase()}` ||
      t.externalId?.toLowerCase().endsWith(`:${alert.referenceNo.toLowerCase()}`)
    ))
  )) {
    return {
      success: true,
      transactionId: alert.id,
      isDuplicate: true,
    };
  }

  const account = resolveSmsImportAccount(store.accounts, alert, targetAccountId);

  const txn: Transaction = {
    id: createId(),
    accountId: account.id,
    amount: alert.amount,
    type: alert.type,
    category: alert.category,
    merchant: alert.merchant,
    paymentMethod: alert.paymentMethod,
    date: alert.date,
    source: "sync",
    externalId: alert.externalId || alert.referenceNo,
  };

  await store.addTransaction(txn);
  const saved = useFinanceStore.getState().transactions.some((transaction) => transaction.externalId === txn.externalId);
  if (!saved) return { success: false, transactionId: txn.id, isDuplicate: true };

  return {
    success: true,
    transactionId: txn.id,
    isDuplicate: false,
  };
}

/**
 * Imports multiple parsed SMS alerts into the ledger in batch
 * Synchronizes each and every message to record the transaction and update account balances
 */
export async function importBatchSMSAlerts(
  alerts: ParsedSMSAlert[],
  targetAccountId?: string
): Promise<{ importedCount: number; duplicateCount: number; failedCount: number; failedIds: string[]; transactionIds: string[] }> {
  let importedCount = 0;
  let duplicateCount = 0;
  const transactionIds: string[] = [];
  const failedIds: string[] = [];

  for (const alert of alerts) {
    try {
      const res = await importParsedSMSAlert(alert, targetAccountId);
      if (res.isDuplicate) {
        duplicateCount++;
      } else if (res.success) {
        importedCount++;
        transactionIds.push(res.transactionId);
      } else {
        failedIds.push(alert.id);
      }
    } catch {
      failedIds.push(alert.id);
    }
  }

  return { importedCount, duplicateCount, failedCount: failedIds.length, failedIds, transactionIds };
}
