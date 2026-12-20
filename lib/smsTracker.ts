import * as Clipboard from "expo-clipboard";
import { Account, Transaction, TransactionType } from "./types";
import { createId } from "./id";
import { useFinanceStore } from "./store";
import {
  getCachedSmsSenderRules,
  SenderTrustLevel,
  SmsSenderRules,
  SmsSenderVerification,
  verifySmsSender,
} from "./smsSenderRules";

export type SmsMessageClass =
  | "debit"
  | "credit"
  | "upi"
  | "card"
  | "atm"
  | "bank_transfer"
  | "refund"
  | "reversal"
  | "failed"
  | "pending"
  | "balance_only"
  | "otp"
  | "promotional";

export interface ParsedSMSAlert {
  id: string;
  sender?: string;
  bankName?: string;
  amount: number;
  currency: string;
  type: "income" | "expense";
  transactionType: TransactionType;
  messageClass: SmsMessageClass;
  merchant: string;
  category: string;
  accountTail?: string;
  matchedAccountId?: string;
  destinationAccountId?: string;
  paymentMethod: string;
  referenceNo?: string;
  externalId?: string;
  captureId?: string;
  date: string;
  transactionTime?: string;
  availableBalance?: number;
  rawText: string;
  isDuplicate?: boolean;
  isReversal?: boolean;
  isSelfTransfer?: boolean;
  isCardBillPayment?: boolean;
  autoImportEligible?: boolean;
  autoImportBlockedReason?: string;
  fingerprint?: string;
  senderVerified?: boolean;
  senderTrust?: SenderTrustLevel;
}

export interface SmsPipelineInspection {
  senderVerification: SmsSenderVerification;
  messageClass: SmsMessageClass;
  accepted: boolean;
  autoImportEligible: boolean;
  stage: "passed" | "sender_verification" | "classification" | "extraction" | "duplicate" | "review_required";
  reason: string;
  parsed: ParsedSMSAlert | null;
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
    sender: "AD-HDFCBK",
    text: "Dear Customer, Rs. 650.00 debited from A/C **4821 to SWIGGY on 21-Oct-26 19:42 via UPI. Ref 4291802912. Avail Bal: Rs 45,200.00.",
    expectedAmount: 650,
    type: "expense",
  },
  {
    bank: "State Bank of India",
    sender: "VK-SBIINB",
    text: "Your A/c **1920 credited by INR 1,45,000.00 on 20-Oct-26 by NEFT/ACME GLOBAL TECH CORP. Available Bal: Rs 2,10,400.00.",
    expectedAmount: 145000,
    type: "income",
  },
  {
    bank: "HDFC Bank (Credit Card)",
    sender: "AD-HDFCCC",
    text: "Txn Alert: INR 3,249.00 spent on your HDFC Bank Card ending 9012 at AMAZON INDIA on 19-Oct-26. Avail Limit: Rs 1,96,751.00.",
    expectedAmount: 3249,
    type: "expense",
  },
  {
    bank: "ICICI Bank",
    sender: "JM-ICICIB",
    text: "ICICI Bank Alert: Rs 15,000.00 debited from A/c **5678 on 15-Oct-26 for SIP debit BSE STAR MF. Ref 901284.",
    expectedAmount: 15000,
    type: "expense",
  },
  {
    bank: "Kotak Mahindra Bank",
    sender: "AX-KOTAKB",
    text: "Kotak Bank Alert: Rs. 380.00 debited from A/c **3312 on 18-Oct-26 towards UBER INDIA. Ref: 80921.",
    expectedAmount: 380,
    type: "expense",
  },
  {
    bank: "Axis Bank",
    sender: "VM-AXISBK",
    text: "Axis Bank: Rs 2,400.00 paid towards TATA POWER ELECTRICITY from A/C 4264 on 22-Oct-26. UPI Ref: AX4910281.",
    expectedAmount: 2400,
    type: "expense",
  },
  {
    bank: "Google Pay / PhonePe UPI",
    sender: "AD-GPAYIN",
    text: "Paid Rs 520.00 to ZOMATO via UPI on 21-Oct-26. UPI Ref 4291084201. A/C ending 4821.",
    expectedAmount: 520,
    type: "expense",
  },
  {
    bank: "Paytm Payments Bank",
    sender: "VM-PAYTMB",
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
  else if (lower.includes("rtgs")) paymentMethod = "RTGS";
  else if (lower.includes("atm ") || lower.includes("cash wdl")) paymentMethod = "Cash";
  else if (lower.includes("nach") || lower.includes("ach/")) paymentMethod = "Auto-Debit / NACH";

  if (lower.includes("swiggy")) return { cleanMerchant: "Swiggy", category: "Food", paymentMethod };
  if (lower.includes("zomato")) return { cleanMerchant: "Zomato", category: "Food", paymentMethod };
  if (lower.includes("blinkit") || lower.includes("zepto") || lower.includes("bigbasket") || lower.includes("instamart") || lower.includes("dmart") || lower.includes("dunzo")) {
    return { cleanMerchant: "Groceries & Delivery", category: "Food", paymentMethod };
  }
  if (lower.includes("starbucks") || lower.includes("cafe coffee day") || lower.includes("mcdonald") || lower.includes("burger king") || lower.includes("domino") || lower.includes("kfc") || lower.includes("pizza hut")) {
    return { cleanMerchant: "Cafe & Dining", category: "Food", paymentMethod };
  }

  if (lower.includes("amazon")) return { cleanMerchant: "Amazon India", category: "Shopping", paymentMethod };
  if (lower.includes("flipkart")) return { cleanMerchant: "Flipkart", category: "Shopping", paymentMethod };
  if (lower.includes("myntra") || lower.includes("ajio") || lower.includes("zara") || lower.includes("nykaa") || lower.includes("meesho")) {
    return { cleanMerchant: "Fashion & Retail", category: "Shopping", paymentMethod };
  }

  if (lower.includes("uber")) return { cleanMerchant: "Uber", category: "Transport", paymentMethod };
  if (lower.includes("ola cabs") || lower.includes("olacabs") || lower.includes("rapido") || lower.includes("namma yatri")) {
    return { cleanMerchant: "Cab & Ride", category: "Transport", paymentMethod };
  }
  if (lower.includes("fastag") || /\btoll\b/.test(lower)) {
    return { cleanMerchant: "FASTag / Toll", category: "Transport", paymentMethod };
  }
  if (lower.includes("metro") || lower.includes("dmrc") || lower.includes("bmtc") || lower.includes("petrol") || lower.includes("indianoil") || lower.includes("bpcl") || lower.includes("hpcl") || /\bshell\b/.test(lower)) {
    return { cleanMerchant: "Transit & Fuel", category: "Transport", paymentMethod };
  }
  if (lower.includes("makemytrip") || lower.includes("irctc") || lower.includes("indigo") || lower.includes("ixigo") || lower.includes("goibibo") || lower.includes("air india")) {
    return { cleanMerchant: "Travel & Transit", category: "Travel", paymentMethod };
  }

  if (lower.includes("airtel") || lower.includes("jio") || lower.includes("vi telecom") || lower.includes("bsnl") || lower.includes("act fibernet")) {
    return { cleanMerchant: "Telecom & Internet", category: "Bills", paymentMethod };
  }
  if (lower.includes("electricity") || lower.includes("bescom") || lower.includes("msedcl") || lower.includes("tata power") || lower.includes("adani") || lower.includes("bses")) {
    return { cleanMerchant: "Electricity Bill", category: "Bills", paymentMethod };
  }
  if (lower.includes("bbps") || lower.includes("billpay")) {
    return { cleanMerchant: "Utility BillPay", category: "Bills", paymentMethod };
  }

  if (lower.includes("apollo") || lower.includes("pharmeasy") || lower.includes("1mg") || lower.includes("netmeds") || lower.includes("hospital") || lower.includes("clinic") || lower.includes("pharmacy")) {
    return { cleanMerchant: "Pharmacy & Health", category: "Healthcare", paymentMethod };
  }

  if (lower.includes("nobroker") || lower.includes("mygate") || /\brent\b/i.test(lower)) {
    return { cleanMerchant: "Rent & Housing", category: "Rent", paymentMethod };
  }

  if (lower.includes("zerodha") || lower.includes("groww") || lower.includes("angel one") || lower.includes("upstox") || lower.includes("kuvera")) {
    return { cleanMerchant: "Brokerage Funds", category: "Investments", paymentMethod };
  }
  if (lower.includes("bse star") || lower.includes("nsdl") || lower.includes("cdsl") || lower.includes("mutual fund") || /\bmf\b/.test(lower)) {
    return { cleanMerchant: "Mutual Fund Investment", category: "Investments", paymentMethod };
  }

  if (lower.includes("salary") || lower.includes("sal cr") || lower.includes("payroll")) {
    return { cleanMerchant: "Company Payroll", category: "Salary", paymentMethod };
  }

  if (lower.includes("netflix")) return { cleanMerchant: "Netflix", category: "Subscriptions", paymentMethod };
  if (lower.includes("spotify")) return { cleanMerchant: "Spotify", category: "Subscriptions", paymentMethod };
  if (lower.includes("hotstar") || lower.includes("prime video") || lower.includes("apple.com") || lower.includes("youtube")) {
    return { cleanMerchant: "Digital Subscription", category: "Subscriptions", paymentMethod };
  }
  if (lower.includes("bookmyshow") || lower.includes("pvr") || lower.includes("inox")) {
    return { cleanMerchant: "Movies & Events", category: "Entertainment", paymentMethod };
  }

  if (/\bemi\b/.test(lower) || lower.includes("loan debit") || lower.includes("home loan") || lower.includes("car loan")) {
    return { cleanMerchant: "Loan EMI", category: "Loans & EMI", paymentMethod };
  }

  if (text.startsWith("UPI/") || text.startsWith("upi/")) {
    const parts = text.split("/");
    if (parts.length >= 4) {
      const vpa = parts[3];
      return { cleanMerchant: vpa, category: "Other", paymentMethod: "UPI" };
    }
  }
  if (/^upi[-:]/i.test(text)) {
    const parts = text.split(/[-:/]+/).filter((part) => part && !/^upi$/i.test(part) && !/^\d{5,}$/.test(part));
    if (parts[0]) {
      return { cleanMerchant: parts[0].trim().substring(0, 32), category: "Other", paymentMethod: "UPI" };
    }
  }

  const clean = text.replace(/[^a-zA-Z0-9\s.&@-]/g, " ").replace(/\s+/g, " ").trim().substring(0, 32);
  return { cleanMerchant: clean || "General Transaction", category: "Other", paymentMethod };
}

const OTP_PATTERN = /\b(?:otp|one[\s-]?time password|verification code|login code|auth(?:entication)? code|do not share(?: this)? (?:code|otp))\b/i;
const COLLECT_OR_STATEMENT_PATTERN = /\b(?:collect\s+request|upi\s+collect|has\s+requested\s+(?:₹|rs\.?|inr|\d)|requesting\s+money|statement\s+(?:generated|is\s+ready)|monthly\s+statement|credit\s+card\s+statement|e[\s-]?statement|total\s+(?:amount\s+)?due|minimum\s+(?:amount\s+)?due|min(?:imum)?\s+amt\s+due)\b/i;
const PROMO_OR_REMINDER_PATTERN = /\b(?:payment request|request(?:ing|ed)? money|has requested|payment due|minimum due|due date|bill reminder|statement generated|offer|discount|coupon|promotion|promo code|claim now|apply now|pre[\s-]?approved|reward points|referral|refer a friend|refer and earn|invite friends?|gift voucher|voucher|prize|scratch card|spin and win|save up to|limited time|cashback awaits|win surprise|valid today only|expires today|enjoy up to|t&c apply|using code)\b/i;
const FAILED_PATTERN = /\b(?:failed|declined|cancelled|canceled|void(?:ed)?|aborted|timed\s*out|unsuccessful(?:ly)?|not (?:debited|credited|completed|successful|processed)|could not be (?:processed|completed)|unable to process|rejected|bounced)\b/i;
const PENDING_PATTERN = /\b(?:pending|initiated|in progress|processing|scheduled|upcoming|will be (?:debited|credited|received|paid|sent|transferred|refunded)|awaiting confirmation|standing\s+instruction.*(?:set|created|registered|enabled)|autopay.*(?:set|created|registered|enabled|upcoming)|mandate\s+(?:created|registered|set|approved))\b/i;
const REVERSAL_PATTERN = /\b(?:revers(?:ed|al)|auto[\s-]?reversed|chargeback|rolled back)\b/i;
const REFUND_PATTERN = /\b(?:refund(?:ed)?|cashback credited|merchant refund|return credit)\b/i;
const BALANCE_LABEL_PATTERN = /\b(?:available\s+|avl\.?\s+|closing\s+|clear\s+|ledger\s+)?(?:balance|bal)\b/i;
const OWN_ACCOUNT_TARGET_RE = "(?:bank\\s+|savings?\\s+|current\\s+|paytm\\s+|amazon\\s+pay\\s+|phonepe\\s+|gpay\\s+|upi\\s+)?(?:a\\/c|acct|acc|account|wallet)";
const CR_NOUN_RE = "cr(?=\\.?\\s+(?:by\\b|of\\b|to\\b|in\\b|into\\b|rs\\.?|rupees?\\b|inr\\b|₹))";
const INBOUND_TO_OWN_TARGET_RE = `(?:added|transferred|deposited|credited|paid|sent|remitted|received)\\s+[^.!?\\n]{0,45}?\\b(?:to|in|into)\\s+your\\s+${OWN_ACCOUNT_TARGET_RE}`;
const PAID_OR_SENT_TO_YOU_RE = "(?:paid\\s+(?:you|[^.!?\\n]{0,40}?\\bto\\s+you)|sent\\s+(?:to\\s+you|you|[^.!?\\n]{0,40}?\\bto\\s+you))";
const CREDIT_NOUN_RE = `(?:credit\\s+alert|a\\s+credit\\s+of|credit\\s+(?:of|for|by)|credit\\s+(?:in|to|into)\\s+(?:your\\s+)?${OWN_ACCOUNT_TARGET_RE}|${CR_NOUN_RE})`;

const SETTLED_MOVEMENT_PATTERN = new RegExp(
  `\\b(?:debited|credited|withdrawn|deposited|spent|received|refunded|reversed|successfully\\s+paid|paid\\b|purchased|transferred|sent\\b.{0,45}\\b(?:to|via|using|you)|${PAID_OR_SENT_TO_YOU_RE}|${INBOUND_TO_OWN_TARGET_RE}|${CREDIT_NOUN_RE})\\b`,
  "i"
);

function isCreditDirectionPhrase(word: string): boolean {
  if (/^(?:credited|received|deposited|refunded|reversed|payment received|money received|credit alert|a credit|credit|cr)$/.test(word)) {
    return true;
  }
  if (/^(?:credit|cr)\s+(?:of|for|by|to|in|into|alert)\b/.test(word)) {
    return true;
  }
  if (/^a\s+credit\s+of\b/.test(word)) {
    return true;
  }
  if (/^(?:credited|deposited|added|transferred|paid|sent|remitted|received|payment)\b.*\b(?:to|in|into)\s+your\b/.test(word)) {
    return true;
  }
  if (/^(?:paid|sent)\b.*\byou\b/.test(word)) {
    return true;
  }
  return false;
}

/** Removes invisible email/preheader padding code points and excess blank lines. */
export function stripInvisibleNotificationText(value: string): string {
  return (value || "")
    .replace(/[\u034F\u00AD\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]+/g, "")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\r?\n(?:[ \t]*\r?\n){2,}/g, "\n\n")
    .trim();
}

/**
 * Combines notification headlines (e.g., "Rahul paid you ₹55") with body text
 * ("Deposited to your bank account...") so both payer and destination details are parsed together.
 */
export function composeNotificationText(
  text: string,
  sender: string = "",
  sourceType?: string
): string {
  const cleanText = stripInvisibleNotificationText(text);
  const cleanSender = stripInvisibleNotificationText(sender);
  if (!cleanSender) return cleanText;
  if (!cleanText) return cleanSender;
  if (cleanText.toLowerCase().includes(cleanSender.toLowerCase())) return cleanText;

  const senderHasTransactionSignal =
    /\s/.test(cleanSender) &&
    (/(?:paid\s+you|sent\s+(?:to\s+)?you|money\s+received|received|credited|debited|deposited|transferred|added|paid|sent|spent|refunded|reversed|withdrawn)/i.test(cleanSender) ||
      /(?:₹|\brs\.?|\binr|\$|€|£)\s*\d|\d[\d,]*(?:\.\d{1,2})?\s*(?:₹|rs\.?|inr)/i.test(cleanSender));

  if (!senderHasTransactionSignal && sourceType !== "notification") {
    return cleanText;
  }
  return senderHasTransactionSignal ? `${cleanSender}. ${cleanText}` : cleanText;
}

/**
 * Classifies an SMS or financial notification into one of the 13 canonical FinanceOS classes.
 */
export function classifySmsMessage(text: string, sender: string = ""): SmsMessageClass {
  const raw = (text || "").trim();
  const combined = `${sender} ${raw}`.trim();

  if (OTP_PATTERN.test(raw)) return "otp";
  if (FAILED_PATTERN.test(raw)) return "failed";
  if (PENDING_PATTERN.test(raw)) return "pending";

  if (COLLECT_OR_STATEMENT_PATTERN.test(raw)) return "promotional";
  const hasSettled = SETTLED_MOVEMENT_PATTERN.test(raw);
  if (PROMO_OR_REMINDER_PATTERN.test(raw) && !/\b(?:debited|withdrawn|spent|refunded|reversed)\b/i.test(raw)) {
    return "promotional";
  }
  if (/\bcashback of\b/i.test(raw) && !/\b(?:credited|deposited|received in|refunded)\b/i.test(raw)) {
    return "promotional";
  }

  if (BALANCE_LABEL_PATTERN.test(raw) && !hasSettled) {
    return "balance_only";
  }
  if (!/\d/.test(raw) && !REVERSAL_PATTERN.test(raw) && !REFUND_PATTERN.test(raw)) {
    return "promotional";
  }

  if (REVERSAL_PATTERN.test(raw)) return "reversal";
  if (REFUND_PATTERN.test(raw)) return "refund";
  if (/\b(?:atm|cash wdl|cash withdrawal|withdrawn\s+(?:from|at)\s+atm)\b/i.test(raw)) return "atm";
  if (/\b(?:neft|imps|rtgs|bank transfer|wire transfer|self transfer|own a\/c)\b/i.test(raw)) return "bank_transfer";
  if (/\b(?:credit card|debit card|card ending|pos\b|ecom\b|mastercard|visa|rupay)\b/i.test(raw)) return "card";
  if (/\b(?:upi|vpa|gpay|google pay|phonepe|paytm|bhim|@ok|@ybl|@ibl|@paytm)\b/i.test(combined)) return "upi";

  if (
    new RegExp(
      `\\b(?:credited|received|deposited|${PAID_OR_SENT_TO_YOU_RE}|${INBOUND_TO_OWN_TARGET_RE}|${CREDIT_NOUN_RE})\\b`,
      "i"
    ).test(raw) &&
    !/\bdebited\b/i.test(raw)
  ) {
    return "credit";
  }
  if (/\b(?:debited|spent|paid|withdrawn|purchased|sent|transferred)\b/i.test(raw)) return "debit";

  if (BALANCE_LABEL_PATTERN.test(raw)) return "balance_only";
  return "promotional";
}

/** Require evidence that money actually moved; requests, offers, balance-only, failed, and pending payments stay out of the ledger. */
export function isCompletedFinancialTransactionMessage(text: string, sender: string = ""): boolean {
  const cls = classifySmsMessage(text, sender);
  if (
    cls === "otp" ||
    cls === "promotional" ||
    cls === "failed" ||
    cls === "pending" ||
    cls === "balance_only"
  ) {
    return false;
  }

  const raw = (text || "").trim();
  if (raw.length < 10) return false;
  return (
    SETTLED_MOVEMENT_PATTERN.test(raw) ||
    /\b(?:transaction|payment|purchase)\b.{0,80}\b(?:successful|completed|processed)\b/i.test(raw) ||
    /\b(?:revers(?:ed|al)|refund(?:ed)?)\b/i.test(raw)
  );
}

function detectCurrency(raw: string): string {
  if (/(?:\$|USD\b)/i.test(raw)) return "USD";
  if (/(?:€|EUR\b)/i.test(raw)) return "EUR";
  if (/(?:£|GBP\b)/i.test(raw)) return "GBP";
  return "INR";
}

function extractAvailableBalance(raw: string): number | undefined {
  const match = raw.match(
    /(?:(?:available|avail\.?|avl\.?|closing|clear|ledger)\s+(?:bal(?:ance)?|limit|lmt))\s*(?:is|as\s+on|:|=|-)?\s*(?:rs\.?|inr|₹|\$|eur|gbp)?\s*(\d[\d,]*(?:\.\d{1,2})?)/i
  );
  if (!match?.[1]) return undefined;
  const parsed = Number(match[1].replace(/,/g, ""));
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined;
}

function extractTransactionTime(raw: string): { hours: number; minutes: number; seconds: number; label: string } | undefined {
  // Matches 19:42, 19:42:15, 07:42 PM, 7:42am
  const match = raw.match(/\b(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(am|pm)?\b/i);
  if (!match) return undefined;
  let hours = Number(match[1]);
  const minutes = Number(match[2]);
  const seconds = match[3] ? Number(match[3]) : 0;
  const meridiem = match[4]?.toLowerCase();

  if (minutes > 59 || seconds > 59 || hours > 23) return undefined;
  if (meridiem === "pm" && hours < 12) hours += 12;
  if (meridiem === "am" && hours === 12) hours = 0;

  const hh = String(hours).padStart(2, "0");
  const mm = String(minutes).padStart(2, "0");
  const ss = String(seconds).padStart(2, "0");
  return {
    hours,
    minutes,
    seconds,
    label: match[3] ? `${hh}:${mm}:${ss}` : `${hh}:${mm}`,
  };
}

function buildMessageFingerprint(raw: string): string {
  // Strip variable balance/limit suffixes so carrier & app copies produce a consistent structural fingerprint.
  const withoutBalance = raw
    .replace(/\b(?:available|avail\.?|avl\.?|closing|clear)\s+(?:bal(?:ance)?|limit|lmt)\b.*$/i, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();

  return (withoutBalance || raw.toLowerCase().replace(/\s+/g, " ").trim())
    .split("")
    .reduce((hash, character) => Math.imul(hash ^ character.charCodeAt(0), 16777619) >>> 0, 2166136261)
    .toString(16)
    .padStart(8, "0");
}

const BANK_NAME_RULES: Array<{ name: string; senderTokens: string[]; bodyPatterns: RegExp[] }> = [
  { name: "HDFC Bank", senderTokens: ["HDFC"], bodyPatterns: [/\bhdfc\s*bank\b/i, /\bhdfcbk\b/i, /\bhdfc\b/i] },
  { name: "State Bank of India", senderTokens: ["SBI"], bodyPatterns: [/\bstate bank of india\b/i, /\bstate bank\b/i, /\bsbi\b/i, /\bsbi(?:inb|crd|upi|yono|psg)\b/i] },
  { name: "ICICI Bank", senderTokens: ["ICICI"], bodyPatterns: [/\bicici\s*bank\b/i, /\bicici\b/i] },
  { name: "Axis Bank", senderTokens: ["AXIS"], bodyPatterns: [/\baxis\s*bank\b/i, /\baxisbk\b/i, /\baxis\b/i] },
  { name: "Kotak Mahindra Bank", senderTokens: ["KOTAK"], bodyPatterns: [/\bkotak\b/i] },
  { name: "Punjab National Bank", senderTokens: ["PNB"], bodyPatterns: [/\bpunjab national\b/i, /\bpnb\b/i] },
  { name: "Bank of Baroda", senderTokens: ["BOB"], bodyPatterns: [/\bbank of baroda\b/i, /\bbaroda\b/i, /\bbob(?:card|sms|txn)?\b/i] },
  { name: "Canara Bank", senderTokens: ["CANARA", "CANBNK"], bodyPatterns: [/\bcanara\b/i, /\bcanbnk\b/i] },
  { name: "IndusInd Bank", senderTokens: ["INDUS"], bodyPatterns: [/\bindusind\b/i] },
  { name: "IDFC FIRST Bank", senderTokens: ["IDFC"], bodyPatterns: [/\bidfc\b/i] },
  { name: "Yes Bank", senderTokens: ["YESB", "YES BANK"], bodyPatterns: [/\byes\s*bank\b/i, /\byesb\b/i] },
  { name: "Federal Bank", senderTokens: ["FEDERAL", "FEDB"], bodyPatterns: [/\bfederal\s*bank\b/i, /\bfedb\b/i] },
  { name: "Union Bank of India", senderTokens: ["UNION", "UBOI"], bodyPatterns: [/\bunion\s*bank\b/i, /\buboi\b/i] },
  { name: "Paytm Payments Bank", senderTokens: ["PAYTM"], bodyPatterns: [/\bpaytm\b/i] },
  { name: "PhonePe UPI", senderTokens: ["PHONEPE", "PHONPE"], bodyPatterns: [/\bphonepe\b/i, /\bphonpe\b/i] },
  { name: "Google Pay", senderTokens: ["GPAY", "GOOGLE PAY"], bodyPatterns: [/\bgoogle\s*pay\b/i, /\bgpay\b/i] },
  { name: "Amazon Pay", senderTokens: ["AMAZON", "AMZPAY"], bodyPatterns: [/\bamazon\s*pay\b/i, /\bamzpay\b/i] },
  { name: "CRED", senderTokens: ["CRED"], bodyPatterns: [/\bcred(?:\s*pay|\s*app|\s*club)?\b/i] },
];

function detectBankName(sender: string, lower: string, institutionHint?: string): string {
  const senderUpper = (sender || "").toUpperCase();
  for (const rule of BANK_NAME_RULES) {
    if (rule.senderTokens.some((token) => senderUpper.includes(token))) {
      return rule.name;
    }
  }
  for (const rule of BANK_NAME_RULES) {
    if (rule.bodyPatterns.some((pattern) => pattern.test(lower))) {
      return rule.name;
    }
  }
  return institutionHint || "Bank Alert";
}

function accountMatchesTail(account: Account, tail: string): boolean {
  return account.name.includes(tail) ||
    (account as Account & { accountNumber?: string }).accountNumber?.endsWith(tail) === true;
}

/**
 * Runs the full FinanceOS SMS processing pipeline on one incoming message:
 * Sender verification -> Classification -> Extraction -> Validation -> Duplicate detection.
 */
export function inspectSmsMessage(
  text: string,
  sender: string = "BANK_ALERT",
  metadata?: { id?: string; postedAt?: number; packageName?: string },
  options?: {
    sourceType?: "sms" | "notification" | "manual_paste" | "clipboard";
    rules?: SmsSenderRules;
  }
): SmsPipelineInspection {
  const sourceType = options?.sourceType ?? "manual_paste";
  const rules = options?.rules ?? getCachedSmsSenderRules();
  const senderVerification = verifySmsSender(sender, {
    packageName: metadata?.packageName,
    rules,
    sourceType,
  });

  const raw = composeNotificationText(text, sender, sourceType);

  if (senderVerification.blocked) {
    return {
      senderVerification,
      messageClass: classifySmsMessage(raw, sender),
      accepted: false,
      autoImportEligible: false,
      stage: "sender_verification",
      reason: senderVerification.reason,
      parsed: null,
    };
  }

  const messageClass = classifySmsMessage(raw, sender);
  if (raw.length < 10) {
    return {
      senderVerification,
      messageClass,
      accepted: false,
      autoImportEligible: false,
      stage: "classification",
      reason: "Message too short to contain a financial transaction.",
      parsed: null,
    };
  }

  if (
    messageClass === "otp" ||
    messageClass === "promotional" ||
    messageClass === "failed" ||
    messageClass === "pending" ||
    messageClass === "balance_only"
  ) {
    let rejectionReason = "Non-transaction message ignored.";
    switch (messageClass) {
      case "otp":
        rejectionReason = "Verification code / OTP detected — never imported.";
        break;
      case "promotional":
        rejectionReason = "Promotional, payment-request, or billing reminder ignored.";
        break;
      case "failed":
        rejectionReason = "Failed/declined transaction ignored.";
        break;
      case "pending":
        rejectionReason = "Pending/scheduled transaction held out of settled ledger.";
        break;
      case "balance_only":
        rejectionReason = "Balance-only notification contains no settled transaction.";
        break;
    }
    return {
      senderVerification,
      messageClass,
      accepted: false,
      autoImportEligible: false,
      stage: "classification",
      reason: rejectionReason,
      parsed: null,
    };
  }

  if (!isCompletedFinancialTransactionMessage(raw, sender)) {
    return {
      senderVerification,
      messageClass,
      accepted: false,
      autoImportEligible: false,
      stage: "classification",
      reason: "Message does not confirm completed money movement.",
      parsed: null,
    };
  }

  const lower = raw.toLowerCase();
  const directions = Array.from(
    raw.matchAll(
      new RegExp(
        `\\b(${PAID_OR_SENT_TO_YOU_RE}|${INBOUND_TO_OWN_TARGET_RE}|credited\\s+(?:to|in|into)\\s+your|deposited\\s+(?:in|into|to)\\s+your|received\\s+from|payment\\s+received|money\\s+received|${CREDIT_NOUN_RE}|payment\\s+[^.!?\\n]{0,45}?\\b(?:to|in|into)\\s+your\\s+${OWN_ACCOUNT_TARGET_RE}|debited|credited|spent|paid|withdrawn|received|deposited|refunded|reversed|sent|purchased|transferred)\\b`,
        "gi"
      )
    )
  ).map((match) => ({
    word: match[0].toLowerCase().replace(/\s+/g, " "),
    index: match.index || 0,
  }));
  if (
    directions.length === 0 &&
    /\b(?:transaction|payment|purchase)\b.{0,80}\b(?:successful|completed|processed)\b/i.test(raw)
  ) {
    const paymentIndex = raw.search(/\b(?:transaction|payment|purchase)\b/i);
    directions.push({ word: "paid", index: Math.max(0, paymentIndex) });
  }
  if (directions.length === 0) {
    return {
      senderVerification,
      messageClass,
      accepted: false,
      autoImportEligible: false,
      stage: "extraction",
      reason: "Could not identify debit or credit direction.",
      parsed: null,
    };
  }

  const currency = detectCurrency(raw);
  const currencyMoneyMatches = Array.from(
    raw.matchAll(/(?:(?:rs\.?|rupees?|rupaye|rupay|inr|₹|usd|\$|eur|€|gbp|£)\s*(\d[\d,]*(?:\.\d{1,2})?)|(\d[\d,]*(?:\.\d{1,2})?)\s*(?:rs\.?|rupees?|rupaye|rupay|inr|₹|usd|eur|gbp))/gi)
  );
  const bareVerbMoneyMatches = currencyMoneyMatches.length === 0
    ? Array.from(raw.matchAll(/\b(?:debited|credited|spent|paid|withdrawn|received|deposited|refunded|reversed|transferred)\s+(?:by|for|of|with)?\s*(\d[\d,]*(?:\.\d{1,2})?)\b(?!\s*(?:%|percent|times?|pts|points?|days?|hrs?|hours?|mins?|stars?|:))/gi))
    : [];
  const moneyMatches = currencyMoneyMatches.length > 0 ? currencyMoneyMatches : bareVerbMoneyMatches;
  if (moneyMatches.length === 0) {
    return {
      senderVerification,
      messageClass,
      accepted: false,
      autoImportEligible: false,
      stage: "extraction",
      reason: "Could not extract a valid transaction amount.",
      parsed: null,
    };
  }

  // Prefer the amount closest to a transaction verb. Balance and credit-limit figures are excluded.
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
    const beforeAmount = raw.slice(Math.max(0, amountIndex - 56), amountIndex);
    const isBalanceOrLimit = /\b(?:available\s+|avail\.?\s+|avl\.?\s+|closing\s+|clear\s+|current\s+|min(?:imum)?\s+|ledger\s+)?(?:balance|bal|limit|lmt)(?:\s+(?:left|remaining|after\s+\w+|in\s+a\/c))?\s*(?:is|as\s+on)?\s*[:=-]?\s*$/i.test(beforeAmount);
    return {
      amount: Number(amountText.replace(/,/g, "")),
      direction: nearestDirection.direction,
      score: nearestDirection.distance + (isBalanceOrLimit ? 10_000 : 0),
    };
  }).filter((candidate) => Number.isFinite(candidate.amount) && candidate.amount > 0);

  const selectedAmount = amountCandidates.sort((a, b) => a.score - b.score)[0];
  if (!selectedAmount || selectedAmount.score >= 500) {
    return {
      senderVerification,
      messageClass,
      accepted: false,
      autoImportEligible: false,
      stage: "extraction",
      reason: "Matched amount appears to belong to balance/limit rather than a transaction.",
      parsed: null,
    };
  }

  const isReversal = messageClass === "reversal";
  const isRefund = messageClass === "refund";
  const hasExplicitOutboundCue =
    /\b(?:debited|withdrawn|spent|purchased)\b/i.test(raw) ||
    new RegExp(
      `\\b(?:your\\s+${OWN_ACCOUNT_TARGET_RE}.{0,25}\\bdebited|debited\\s+from\\s+your|(?:paid|sent|transferred|deducted)\\s+from\\s+(?:your\\s+)?(?:${OWN_ACCOUNT_TARGET_RE}|card)|you\\s+(?:have\\s+)?(?:paid|sent|transferred))\\b`,
      "i"
    ).test(raw);
  const isInboundToOwnAccount =
    !hasExplicitOutboundCue &&
    new RegExp(
      `\\b(?:transferred|deposited|added|credited|paid|sent|remitted|received|payment)\\b[^.!?\\n]{0,45}\\b(?:to|in|into)\\s+your\\s+${OWN_ACCOUNT_TARGET_RE}\\b`,
      "i"
    ).test(raw);
  const isPaidOrSentToYou =
    !hasExplicitOutboundCue &&
    /\b(?:paid|sent|transferred|remitted)\s+(?:you\b|[^.!?\n]{0,40}?\bto\s+you\b)/i.test(raw);
  const isHardDebitDirection = /^(?:debited|withdrawn|spent|purchased)$/.test(selectedAmount.direction.word);
  const hasUnambiguousCreditSignal =
    (!hasExplicitOutboundCue && directions.some((d) => isCreditDirectionPhrase(d.word))) ||
    isInboundToOwnAccount ||
    isPaidOrSentToYou;
  const selectedIsCredit =
    isCreditDirectionPhrase(selectedAmount.direction.word) &&
    (!/^(?:paid|sent|transferred|payment)\b/.test(selectedAmount.direction.word) || !hasExplicitOutboundCue);
  const isCreditVerb =
    selectedIsCredit ||
    isInboundToOwnAccount ||
    isPaidOrSentToYou ||
    (!isHardDebitDirection && !hasExplicitOutboundCue && hasUnambiguousCreditSignal);
  const isDebitAndCreditPhrase = /\bdebited\b/i.test(raw) && /\bcredited\b/i.test(raw);
  const amount = selectedAmount.amount;

  // Detect all account tails present in the message
  const tailMatches = Array.from(
    raw.matchAll(/(?:a\/c|card|acct|acc|account)(?:\s*(?:no\.?|ending)?\s*[*Xx]*(\d{3,4}))/gi)
  ).map((m) => m[1]);
  const accountTail = tailMatches[0];
  const secondaryAccountTail = tailMatches.find((tail) => tail !== accountTail);

  const availableBalance = extractAvailableBalance(raw);
  const extractedTime = extractTransactionTime(raw);

  // Reference / UTR / UPI Ref / RRN / IMPS Ref (word-bounded, requires keyword + at least one digit)
  const refMatch = raw.match(
    /(?:\bupi\s*(?:(?:ref(?:\s*no\.?)?|id|txn(?:\s*(?:ref|id))?)\b\s*[:=\-#]?|[:=\-#])\s*((?=.*\d)[A-Za-z0-9]{5,})\b|\bref(?:\s*(?:no\.?|id|#))?\b\s*(?::|=|-|#|\bis\b)?\s*((?=.*\d)[A-Za-z0-9]{5,})\b|\butr(?:\s*no\.?)?\b\s*[:=\-#]?\s*((?=.*\d)[A-Za-z0-9]{5,})\b|\brrn\b\s*[:=\-#]?\s*((?=.*\d)[A-Za-z0-9]{5,})\b|\btxn\s*id\b\s*[:=\-#]?\s*((?=.*\d)[A-Za-z0-9]{5,})\b)/i
  );
  const referenceNo = refMatch ? (refMatch[1] || refMatch[2] || refMatch[3] || refMatch[4] || refMatch[5]) : undefined;

  // Payment method
  let paymentMethod = "Bank Transfer";
  if (messageClass === "upi" || lower.includes("upi") || lower.includes("gpay") || lower.includes("phonepe") || lower.includes("paytm") || lower.includes("bhim")) {
    paymentMethod = "UPI";
  } else if (messageClass === "card" || lower.includes("card")) {
    paymentMethod = lower.includes("credit card") ? "Credit Card" : "Credit/Debit Card";
  } else if (lower.includes("neft")) paymentMethod = "NEFT";
  else if (lower.includes("imps")) paymentMethod = "IMPS";
  else if (lower.includes("rtgs")) paymentMethod = "RTGS";
  else if (messageClass === "atm" || lower.includes("atm")) paymentMethod = "ATM Cash";
  else if (lower.includes("wallet")) paymentMethod = "Wallet";

  const bankName = detectBankName(sender, lower, senderVerification.institution);

  // Merchant / Beneficiary / Payer extraction
  const isSelfAccountPhrase = (value: string) => {
    const trimmed = value.trim();
    return (
      /^(?:a\/c|acct|acc|account|your|my|the|bank|card|wallet|upi|xx+|\*+|\d+)$/i.test(trimmed) ||
      /^(?:your|my|the|own)\s+(?:bank\s+|savings?\s+|current\s+)?(?:a\/c|acct|acc|account|card|wallet)\b/i.test(trimmed) ||
      /^(?:bank\s+(?:a\/c|acct|acc|account)|(?:a\/c|acct|acc|account)\s+(?:no|ending|xx|\d+))\b/i.test(trimmed)
    );
  };
  const merchantSource = raw
    .replace(/\b(Mr|Mrs|Ms|Dr|Shri|Smt)\.\s+/gi, "$1 ")
    .replace(/^(?:Google\s*Pay|PhonePe|Paytm|BHIM)\s*[:-]\s*/i, "");
  let rawMerchant = "";
  const paidYouMatch = merchantSource.match(
    /(?:^|[.\n]\s*)([A-Za-z][A-Za-z0-9\s.&@-]{1,45}?)\s+(?:paid|sent)\s+(?:you\b|[^.!?\n]{0,35}?\bto\s+you\b)/i
  );
  const debitTargetMatchers: Array<RegExpMatchArray | null> = [
    merchantSource.match(/\b(?:trf\s+to|paid\s+to|spent\s+at|purchase\s+at|to|towards|at)\s+([A-Za-z0-9][A-Za-z0-9\s.&@\-_/]{1,50}?)(?=\s+(?:on|via|ref(?:no)?|utr|rrn|using|from|for\s+upi|avl|avail|available|bal|balance|at\s+\d{1,2}:\d{2})\b|\s*;|\.|,|$)/i),
    merchantSource.match(/;\s*([A-Za-z0-9][A-Za-z0-9\s.&@\-_]{1,45}?)\s+(?:credited|debited)\b/i),
    merchantSource.match(/\binfo\s*[:-]\s*([A-Za-z0-9][A-Za-z0-9\s.&@\-_/]{1,50}?)(?=\s+(?:on|avl|avail|ref(?:no)?)\b|\.|,|$)/i),
  ];
  const creditSourceMatchers: Array<RegExpMatchArray | null> = [
    paidYouMatch,
    merchantSource.match(/\b(?:trf\s+from|trf\s+by|received\s+from|paid\s+by|sent\s+by|from)\s+(?!(?:a\/c|acct|acc|account|your|my|bank|card|xx|\*|\d))([A-Za-z][A-Za-z0-9\s.&@-]{1,45}?)(?=\s+(?:to|on|via|ref(?:no)?|utr|rrn|avl|avail|available|bal|balance)\b|\.|,|$)/i),
    merchantSource.match(/\bby\s+(?:NEFT\/|IMPS\/|RTGS\/|UPI\/)?([A-Za-z][A-Za-z0-9\s.&@-]{1,55}?)(?=\s+(?:on|ref(?:no)?|utr|rrn|available|avl)\b|\.|,|$)/i),
  ];
  const candidateMatchers = isCreditVerb
    ? [...creditSourceMatchers, ...debitTargetMatchers]
    : [...debitTargetMatchers, ...creditSourceMatchers];
  for (const candidate of candidateMatchers) {
    if (candidate?.[1] && !isSelfAccountPhrase(candidate[1])) {
      rawMerchant = candidate[1].trim();
      break;
    }
  }
  if (!rawMerchant && sender && !/^(?:BANK_ALERT|UPI|UPI_ALERT|[A-Z]{2}-[A-Z0-9-]+|[A-Z]{2,8}|HDFC.*|SBI.*|ICICI.*|AXIS.*|KOTAK.*|PAYTM|PHONEPE|GOOGLE\s*PAY|GPAY)$/i.test(sender.trim())) {
    rawMerchant = sender.trim();
  }
  if (!rawMerchant) {
    rawMerchant = isReversal
      ? "Transaction Reversal"
      : isRefund
        ? "Merchant Refund"
        : isCreditVerb
          ? (/\b(?:salary|payroll|wages|stipend)\b/i.test(raw) ? "Direct Credit / Salary" : "Bank Credit")
          : "Merchant";
  }

  const classified = classifyIndianNarration(rawMerchant);
  let cleanMerchant = classified.cleanMerchant;
  let category = classified.category;

  // Date + Time extraction
  const baseDate = metadata?.postedAt ? new Date(metadata.postedAt) : new Date();
  let year = baseDate.getFullYear();
  let month = baseDate.getMonth() + 1;
  let day = baseDate.getDate();
  let dateExplicit = false;
  const months: Record<string, number> = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
  const isoMatch = raw.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
  const compactMatch = raw.match(/\b(\d{1,2})(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)(\d{2,4})\b/i);
  const sepMatch = raw.match(/(?:on\s+)?(\d{1,2})[-/](Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec|\d{1,2})[-/](\d{2,4})/i);

  if (isoMatch) {
    const y = Number(isoMatch[1]);
    const m = Number(isoMatch[2]);
    const d = Number(isoMatch[3]);
    const probe = new Date(Date.UTC(y, m - 1, d, 12));
    if (probe.getUTCFullYear() === y && probe.getUTCMonth() === m - 1 && probe.getUTCDate() === d) {
      year = y;
      month = m;
      day = d;
      dateExplicit = true;
    }
  } else if (sepMatch) {
    const d = Number(sepMatch[1]);
    const m = Number.isNaN(Number(sepMatch[2])) ? months[sepMatch[2].toLowerCase()] : Number(sepMatch[2]);
    let y = Number(sepMatch[3]);
    if (y < 100) y += y >= 70 ? 1900 : 2000;
    const probe = new Date(Date.UTC(y, m - 1, d, 12));
    if (probe.getUTCFullYear() === y && probe.getUTCMonth() === m - 1 && probe.getUTCDate() === d) {
      year = y;
      month = m;
      day = d;
      dateExplicit = true;
    }
  } else if (compactMatch) {
    const d = Number(compactMatch[1]);
    const m = months[compactMatch[2].toLowerCase()];
    let y = Number(compactMatch[3]);
    if (y < 100) y += y >= 70 ? 1900 : 2000;
    const probe = new Date(Date.UTC(y, m - 1, d, 12));
    if (probe.getUTCFullYear() === y && probe.getUTCMonth() === m - 1 && probe.getUTCDate() === d) {
      year = y;
      month = m;
      day = d;
      dateExplicit = true;
    }
  }

  let parsedDate: string;
  if (extractedTime) {
    // Combine local calendar date + extracted time cleanly
    const dt = new Date(year, month - 1, day, extractedTime.hours, extractedTime.minutes, extractedTime.seconds);
    parsedDate = dt.toISOString();
  } else if (dateExplicit) {
    parsedDate = new Date(Date.UTC(year, month - 1, day, 12)).toISOString();
  } else {
    parsedDate = baseDate.toISOString();
  }

  const store = useFinanceStore.getState();
  const matchedAccounts = accountTail
    ? store.accounts.filter((a) => accountMatchesTail(a, accountTail))
    : [];
  const matchedAcc = matchedAccounts.length === 1 ? matchedAccounts[0] : undefined;

  const secondaryMatchedAccounts = secondaryAccountTail
    ? store.accounts.filter((a) => accountMatchesTail(a, secondaryAccountTail))
    : [];
  const destinationAccount = secondaryMatchedAccounts.length === 1 && secondaryMatchedAccounts[0].id !== matchedAcc?.id
    ? secondaryMatchedAccounts[0]
    : undefined;

  const isCardBillPaymentPattern = /\b(?:credit card bill|card bill payment|card payment|payment(?:.*)?credit card|billdesk.*card|cred.*card\s*bill)\b/i.test(raw);
  const isCardCreditConfirmation =
    isCardBillPaymentPattern &&
    isCreditVerb &&
    !/\b(?:debited|paid\s+from|transferred\s+from)\b/i.test(raw) &&
    (matchedAcc?.type === "credit_card" || (!matchedAcc && !secondaryAccountTail));
  const isCardBillPayment = isCardBillPaymentPattern && !isCardCreditConfirmation;

  const isExternalToOwnedCredit = isDebitAndCreditPhrase && !matchedAcc && Boolean(destinationAccount);
  let effectiveMatchedAcc = isExternalToOwnedCredit ? destinationAccount : matchedAcc;
  let effectiveAccountTail = isExternalToOwnedCredit ? secondaryAccountTail : accountTail;

  const isSelfTransfer =
    /\b(?:self\s*transfer|own\s*a\/c|own\s*account|transfer\s*to\s*self)\b/i.test(raw) ||
    (isDebitAndCreditPhrase && Boolean(matchedAcc && destinationAccount));

  let resolvedDestinationAccount = isExternalToOwnedCredit ? undefined : destinationAccount;

  // Handle "Payment towards Card **9012 debited from A/c **4821" where card tail appeared first
  const cardDebitSourceTailMatch = isCardBillPayment
    ? raw.match(/(?:debited|paid|deducted|transferred)\s+from\s+(?:your\s+)?(?:a\/c|acct|acc|account)\s*(?:no\.?|ending)?\s*[*Xx]*(\d{3,4})/i)
    : null;
  if (cardDebitSourceTailMatch?.[1] && cardDebitSourceTailMatch[1] !== effectiveAccountTail) {
    const debitTail = cardDebitSourceTailMatch[1];
    const sourceCandidates = store.accounts.filter((a) => accountMatchesTail(a, debitTail));
    const debitAcc = sourceCandidates.length === 1 ? sourceCandidates[0] : undefined;
    if (effectiveMatchedAcc?.type === "credit_card") {
      resolvedDestinationAccount = effectiveMatchedAcc;
    }
    effectiveMatchedAcc = debitAcc;
    effectiveAccountTail = debitTail;
  } else if (
    isCardBillPayment &&
    effectiveMatchedAcc?.type === "credit_card" &&
    resolvedDestinationAccount &&
    resolvedDestinationAccount.type !== "credit_card"
  ) {
    const tmp = effectiveMatchedAcc;
    effectiveMatchedAcc = resolvedDestinationAccount;
    resolvedDestinationAccount = tmp;
    effectiveAccountTail = secondaryAccountTail;
  }

  // If this is a credit card bill payment and the user has a credit card account, route it as transfer/card payment rather than double-counting expenses.
  const creditCardAccount = isCardBillPayment
    ? (resolvedDestinationAccount?.type === "credit_card"
        ? resolvedDestinationAccount
        : store.accounts.find((a) => a.type === "credit_card" && (!effectiveAccountTail || a.id !== effectiveMatchedAcc?.id)))
    : undefined;

  let transactionType: TransactionType = isCreditVerb || isExternalToOwnedCredit ? "income" : "expense";
  let type: "income" | "expense" = isCreditVerb || isExternalToOwnedCredit ? "income" : "expense";
  let resolvedDestinationId: string | undefined = resolvedDestinationAccount?.id;

  if (isReversal) {
    transactionType = "refund";
    category = "Reversal";
    if (cleanMerchant === "Merchant" || cleanMerchant === "Direct Credit / Salary") {
      cleanMerchant = "Reversal Credit";
    }
    type = "income";
  } else if (isRefund) {
    transactionType = "refund";
    if (category === "Other") category = "Refund";
    type = "income";
  } else if (isCardBillPayment) {
    if (creditCardAccount && effectiveMatchedAcc) {
      transactionType = "transfer";
      resolvedDestinationId = creditCardAccount.id;
    } else {
      transactionType = "liability_payment";
    }
    category = "Credit Card Bill";
    if (cleanMerchant === "Merchant") cleanMerchant = creditCardAccount?.name || "Credit Card Payment";
    type = "expense";
  } else if (isSelfTransfer) {
    transactionType = "transfer";
    category = "Transfer";
    if (cleanMerchant === "Merchant" || cleanMerchant === "Direct Credit / Salary") {
      cleanMerchant = resolvedDestinationAccount ? `Transfer to ${resolvedDestinationAccount.name}` : "Self Transfer";
    }
    type = isCreditVerb && !isDebitAndCreditPhrase ? "income" : "expense";
  } else if (isExternalToOwnedCredit) {
    if (cleanMerchant === "Merchant" || cleanMerchant === "Direct Credit / Salary") {
      cleanMerchant = "Bank Credit";
    }
  } else if (messageClass === "atm" && category === "Other") {
    category = "Cash Withdrawal";
    if (cleanMerchant === "Merchant") cleanMerchant = "ATM Withdrawal";
  }

  const fingerprint = buildMessageFingerprint(raw);
  const externalId = referenceNo
    ? `finance-reference:${referenceNo.toLowerCase()}`
    : `finance-alert:${fingerprint}`;

  // Strong multi-signal deduplication (never amount + date alone!)
  const parsedMs = new Date(parsedDate).getTime();
  const isGenericMerchant = (name: string) =>
    ["merchant", "bank credit", "general transaction", "direct credit / salary"].includes(name.trim().toLowerCase());
  const isDuplicate = store.transactions.some((transaction) => {
    if (transaction.externalId === externalId) return true;
    if (referenceNo) {
      const refLower = referenceNo.toLowerCase();
      if (
        transaction.externalId === referenceNo ||
        transaction.externalId === `finance-reference:${refLower}` ||
        transaction.externalId?.toLowerCase().endsWith(`:${refLower}`) ||
        transaction.tags?.includes(`ref:${refLower}`)
      ) {
        return true;
      }
    }
    if (transaction.tags?.includes(`fp:${fingerprint}`)) return true;
    if (
      transaction.source === "sync" &&
      transaction.amount === amount &&
      transaction.type === transactionType &&
      (!effectiveMatchedAcc || transaction.accountId === effectiveMatchedAcc.id) &&
      Math.abs(new Date(transaction.date).getTime() - parsedMs) < 180_000
    ) {
      const existingMerchant = (transaction.merchant || "").toLowerCase();
      const incomingMerchant = cleanMerchant.toLowerCase();
      if (
        existingMerchant === incomingMerchant ||
        isGenericMerchant(existingMerchant) ||
        isGenericMerchant(incomingMerchant)
      ) {
        return true;
      }
    }
    return false;
  });

  // Auto-import safety gates
  let autoImportEligible = true;
  let autoImportBlockedReason: string | undefined;

  if (isReversal) {
    autoImportEligible = false;
    autoImportBlockedReason = "Reversal detected — held for review so it is never counted automatically as new income.";
  } else if (isSelfTransfer && !resolvedDestinationId) {
    autoImportEligible = false;
    autoImportBlockedReason = "Self-transfer detected — select destination account before saving.";
  } else if (
    sourceType !== "manual_paste" &&
    rules.requireVerifiedSenderForAutoSync &&
    !senderVerification.trusted
  ) {
    autoImportEligible = false;
    autoImportBlockedReason = senderVerification.reason;
  }

  const parsedAlert: ParsedSMSAlert = {
    id: metadata?.id ? `finance-notification:${metadata.id}` : externalId,
    sender,
    bankName,
    amount,
    currency,
    type,
    transactionType,
    messageClass,
    merchant: cleanMerchant,
    category,
    accountTail: effectiveAccountTail,
    matchedAccountId: effectiveMatchedAcc?.id,
    destinationAccountId: resolvedDestinationId,
    paymentMethod,
    referenceNo,
    externalId,
    captureId: metadata?.id,
    date: parsedDate,
    transactionTime: extractedTime?.label,
    availableBalance,
    rawText: raw,
    isDuplicate,
    isReversal,
    isSelfTransfer,
    isCardBillPayment,
    autoImportEligible,
    autoImportBlockedReason,
    fingerprint,
    senderVerified: senderVerification.trusted,
    senderTrust: senderVerification.trustLevel,
  };

  if (isDuplicate) {
    return {
      senderVerification,
      messageClass,
      accepted: true,
      autoImportEligible: false,
      stage: "duplicate",
      reason: referenceNo
        ? `Duplicate prevented by reference ID (${referenceNo}).`
        : "Duplicate prevented by message fingerprint.",
      parsed: parsedAlert,
    };
  }

  if (!autoImportEligible) {
    return {
      senderVerification,
      messageClass,
      accepted: true,
      autoImportEligible: false,
      stage: "review_required",
      reason: autoImportBlockedReason || "Held for manual review.",
      parsed: parsedAlert,
    };
  }

  return {
    senderVerification,
    messageClass,
    accepted: true,
    autoImportEligible: true,
    stage: "passed",
    reason: "Verified and ready for ledger import.",
    parsed: parsedAlert,
  };
}

/**
 * Parses an Indian transactional banking SMS (backward-compatible wrapper around inspectSmsMessage).
 */
export function parseFinancialSMS(
  text: string,
  sender: string = "BANK_ALERT",
  metadata?: { id?: string; postedAt?: number; packageName?: string }
): ParsedSMSAlert | null {
  const sourceType = metadata?.packageName
    ? metadata.packageName === "android.sms"
      ? "sms"
      : "notification"
    : "manual_paste";
  return inspectSmsMessage(text, sender, metadata, { sourceType }).parsed;
}

/**
 * Splits multiple SMS messages (pasted in batch, line by line or double newline)
 */
export function parseMultipleSMS(rawBulkText: string): ParsedSMSAlert[] {
  if (!rawBulkText) return [];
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

    const inspection = inspectSmsMessage(text, "BANK_ALERT", undefined, { sourceType: "clipboard" });
    if (inspection.parsed) {
      lastProcessedClipboard = text.trim();
      return inspection.parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function resetClipboardCache(): void {
  lastProcessedClipboard = "";
}

/**
 * Imports a single parsed SMS alert into store and cloud ledger safely,
 * ensuring reversals/refunds/transfers are never misrecorded as new income.
 */
export async function importParsedSMSAlert(
  alert: ParsedSMSAlert,
  targetAccountId?: string
): Promise<{ success: boolean; transactionId: string; isDuplicate?: boolean }> {
  const store = useFinanceStore.getState();

  if (
    alert.isDuplicate ||
    store.transactions.some(
      (t) =>
        t.externalId === alert.externalId ||
        Boolean(
          alert.referenceNo &&
            (t.externalId === alert.referenceNo ||
              t.externalId === `finance-reference:${alert.referenceNo.toLowerCase()}` ||
              t.externalId?.toLowerCase().endsWith(`:${alert.referenceNo.toLowerCase()}`) ||
              t.tags?.includes(`ref:${alert.referenceNo.toLowerCase()}`))
        ) ||
        Boolean(alert.fingerprint && t.tags?.includes(`fp:${alert.fingerprint}`))
    )
  ) {
    return {
      success: true,
      transactionId: alert.id,
      isDuplicate: true,
    };
  }

  const account = resolveSmsImportAccount(store.accounts, alert, targetAccountId);
  const resolvedType: TransactionType = alert.isReversal
    ? "refund"
    : alert.transactionType || alert.type;

  const tags: string[] = [];
  if (alert.isReversal) tags.push("reversal");
  if (alert.isCardBillPayment) tags.push("card_bill");
  if (alert.isSelfTransfer) tags.push("self_transfer");
  if (alert.referenceNo) tags.push(`ref:${alert.referenceNo.toLowerCase()}`);
  if (alert.fingerprint) tags.push(`fp:${alert.fingerprint}`);

  const txn: Transaction = {
    id: createId(),
    accountId: account.id,
    destinationAccountId: resolvedType === "transfer" ? alert.destinationAccountId : undefined,
    amount: alert.amount,
    type: resolvedType,
    category: alert.isReversal ? "Reversal" : alert.category,
    merchant: alert.merchant,
    note: alert.availableBalance !== undefined
      ? `Avl Bal ${alert.currency === "INR" ? "₹" : `${alert.currency} `}${alert.availableBalance.toLocaleString("en-IN")}${alert.referenceNo ? ` · Ref ${alert.referenceNo}` : ""}`
      : alert.referenceNo
        ? `Ref ${alert.referenceNo}`
        : undefined,
    tags: tags.length ? tags : undefined,
    paymentMethod: alert.paymentMethod,
    date: alert.date,
    source: "sync",
    externalId: alert.externalId || alert.referenceNo,
  };

  await store.addTransaction(txn);
  const saved = useFinanceStore
    .getState()
    .transactions.some((transaction) => transaction.externalId === txn.externalId || transaction.id === txn.id);
  if (!saved) return { success: false, transactionId: txn.id, isDuplicate: true };

  return {
    success: true,
    transactionId: txn.id,
    isDuplicate: false,
  };
}

/**
 * Imports multiple parsed SMS alerts into the ledger in batch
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
