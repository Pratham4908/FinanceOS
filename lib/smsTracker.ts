import * as Clipboard from "expo-clipboard";
import { Transaction } from "./types";
import { createId } from "./id";
import { useFinanceStore } from "./store";
import { saveTransaction } from "./cloud";
import { classifyIndianNarration } from "./statementParser";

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
 * Parses an Indian transactional banking SMS
 */
export function parseFinancialSMS(text: string, sender: string = "BANK_ALERT"): ParsedSMSAlert | null {
  if (!text || text.trim().length < 10) return null;
  const raw = text.trim();
  const lower = raw.toLowerCase();

  // Must contain monetary indicators
  const isFinanceAlert =
    lower.includes("rs") ||
    lower.includes("inr") ||
    lower.includes("₹") ||
    lower.includes("debited") ||
    lower.includes("credited") ||
    lower.includes("spent") ||
    lower.includes("paid") ||
    lower.includes("withdrawn") ||
    lower.includes("received");

  if (!isFinanceAlert) return null;

  // Extract Amount: e.g. Rs. 450.00, Rs 1,45,000, INR 3249.00, ₹500
  // Note: Must start with a digit (\d) so a trailing comma from prose isn't matched
  const amountMatch = raw.match(
    /(?:(?:rs\.?|inr|₹)\s*(\d[\d,]*(?:\.\d{1,2})?)|(\d[\d,]*(?:\.\d{1,2})?)\s*(?:rs\.?|inr|₹))/i
  );
  if (!amountMatch) return null;

  const rawAmtStr = amountMatch[1] || amountMatch[2];
  if (!rawAmtStr) return null;

  const amount = parseFloat(rawAmtStr.replace(/,/g, ""));
  if (isNaN(amount) || amount <= 0) return null;

  // Transaction Type: debit or credit
  const isCredit =
    lower.includes("credited") ||
    lower.includes("refund") ||
    lower.includes("cashback") ||
    lower.includes("received") ||
    lower.includes("deposited") ||
    lower.includes("added to");

  const type: "income" | "expense" = isCredit ? "income" : "expense";

  // Account Tail: e.g. A/C **4821, Card ending 9012, A/C 4264
  const accMatch = raw.match(/(?:a\/c|card|acct|acc|account)(?:\s*(?:no\.?|ending)?\s*[\*Xx]*(\d{3,4}))/i);
  const accountTail = accMatch ? accMatch[1] : undefined;

  // Reference / UTR
  const refMatch = raw.match(/(?:ref(?:\s*no\.?|\:)?\s*(\w+)|upi\s*ref(?:\s*no\.?)?\s*(\w+)|utr(?:\s*no\.?)?\s*(\w+)|txn\s*id\s*(\w+))/i);
  const referenceNo = refMatch ? (refMatch[1] || refMatch[2] || refMatch[3] || refMatch[4]) : `sms_${Date.now()}`;

  // Payment method
  let paymentMethod = "UPI";
  if (lower.includes("upi")) paymentMethod = "UPI";
  else if (lower.includes("card")) paymentMethod = "Credit/Debit Card";
  else if (lower.includes("neft")) paymentMethod = "NEFT";
  else if (lower.includes("imps")) paymentMethod = "IMPS";
  else if (lower.includes("atm")) paymentMethod = "ATM Cash";
  else if (lower.includes("wallet")) paymentMethod = "Wallet";

  // Bank name detection from sender or text
  let bankName = "Bank Alert";
  const senderUpper = (sender || "").toUpperCase();
  if (senderUpper.includes("HDFC") || lower.includes("hdfc")) bankName = "HDFC Bank";
  else if (senderUpper.includes("SBI") || lower.includes("sbi") || lower.includes("state bank")) bankName = "State Bank of India";
  else if (senderUpper.includes("ICICI") || lower.includes("icici")) bankName = "ICICI Bank";
  else if (senderUpper.includes("AXIS") || lower.includes("axis")) bankName = "Axis Bank";
  else if (senderUpper.includes("KOTAK") || lower.includes("kotak")) bankName = "Kotak Mahindra Bank";
  else if (senderUpper.includes("PNB") || lower.includes("punjab national")) bankName = "Punjab National Bank";
  else if (senderUpper.includes("PAYTM") || lower.includes("paytm")) bankName = "Paytm Payments Bank";

  // Merchant / Beneficiary deduction
  let rawMerchant = isCredit ? "Direct Credit / Salary" : "Merchant";
  const toMatch = raw.match(/(?:to|towards|at|for|from|by|paid to)\s+([A-Za-z0-9\s\.\&\@\-]+?)(?:\s+on|\s+via|\s+ref|\s+using|\.|\,|$)/i);
  if (toMatch && toMatch[1]) {
    rawMerchant = toMatch[1].trim();
  }

  const { cleanMerchant, category } = classifyIndianNarration(rawMerchant);

  // Check if account tail matches an existing account
  const store = useFinanceStore.getState();
  const matchedAcc = store.accounts.find(
    (a) => accountTail && (a.name.includes(accountTail) || (a as any).accountNumber?.endsWith(accountTail))
  );

  // Check if duplicate transaction already exists in store
  const isDuplicate = store.transactions.some(
    (t) =>
      (referenceNo && t.externalId === referenceNo) ||
      (t.amount === amount && t.type === type && (t.merchant?.toLowerCase() || "") === cleanMerchant.toLowerCase())
  );

  return {
    id: createId(),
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
    date: new Date().toISOString(),
    rawText: raw,
    isDuplicate,
  };
}

/**
 * Splits multiple SMS messages (e.g. pasted in batch)
 */
export function parseMultipleSMS(rawBulkText: string): ParsedSMSAlert[] {
  if (!rawBulkText) return [];
  // Split on double newlines or date headers
  const parts = rawBulkText.split(/\n\s*\n+/);
  const results: ParsedSMSAlert[] = [];

  for (const part of parts) {
    const trimmed = part.trim();
    if (trimmed.length > 15) {
      const parsed = parseFinancialSMS(trimmed);
      if (parsed) results.push(parsed);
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
 * Imports parsed SMS alert into store and cloud
 */
export async function importParsedSMSAlert(
  alert: ParsedSMSAlert,
  targetAccountId?: string
): Promise<{ success: boolean; transactionId: string; isDuplicate?: boolean }> {
  const store = useFinanceStore.getState();

  // Prevent duplicate insertion
  if (alert.referenceNo && store.transactions.some((t) => t.externalId === alert.referenceNo)) {
    return {
      success: true,
      transactionId: alert.id,
      isDuplicate: true,
    };
  }

  // Match or select best account based on account tail
  let matchedAccount = store.accounts.find(
    (a) => alert.accountTail && (a.name.includes(alert.accountTail) || (a as any).accountNumber?.endsWith(alert.accountTail))
  );

  if (!matchedAccount && targetAccountId) {
    matchedAccount = store.accounts.find((a) => a.id === targetAccountId);
  }

  if (!matchedAccount) {
    matchedAccount = store.accounts[0];
  }

  const accountId = matchedAccount ? matchedAccount.id : "a1";

  const txn: Transaction = {
    id: createId(),
    accountId,
    amount: alert.amount,
    type: alert.type,
    category: alert.category,
    merchant: alert.merchant,
    paymentMethod: alert.paymentMethod,
    date: alert.date,
    source: "sync",
    externalId: alert.referenceNo,
  };

  await store.addTransaction(txn);
  void saveTransaction(txn).catch(() => {});

  return {
    success: true,
    transactionId: txn.id,
    isDuplicate: false,
  };
}
