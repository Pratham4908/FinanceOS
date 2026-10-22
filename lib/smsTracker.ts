import { Transaction } from "./types";
import { createId } from "./id";
import { useFinanceStore } from "./store";
import { saveTransaction } from "./cloud";
import { classifyIndianNarration } from "./statementParser";

export interface ParsedSMSAlert {
  id: string;
  sender?: string;
  amount: number;
  type: "income" | "expense";
  merchant: string;
  category: string;
  accountTail?: string;
  paymentMethod: string;
  referenceNo?: string;
  date: string;
  rawText: string;
}

export const SAMPLE_INDIAN_SMS_ALERTS = [
  "Dear Customer, Rs. 650.00 debited from A/C **4821 to SWIGGY on 21-Oct-26 via UPI. Ref 4291802912.",
  "Your A/c **1920 credited by INR 1,45,000.00 on 20-Oct-26 by NEFT/ACME GLOBAL TECH CORP. Available Bal: Rs 2,10,400.00.",
  "Txn Alert: INR 3,249.00 spent on your HDFC Bank Card ending 9012 at AMAZON INDIA on 19-Oct-26. Avail Limit: Rs 1,96,751.00.",
  "Kotak Bank Alert: Rs. 380.00 debited from A/c **3312 on 18-Oct-26 towards UBER INDIA. Ref: 80921.",
  "ICICI Bank Alert: Rs 15,000.00 debited from A/c **5678 on 15-Oct-26 for SIP debit BSE STAR MF. Ref 901284.",
  "Rs 520.00 paid to ZOMATO via UPI on 21-Oct-26. UPI Ref 4291084201.",
];

/**
 * Parses an Indian transactional banking SMS
 */
export function parseFinancialSMS(text: string, sender: string = "BANK_ALERT"): ParsedSMSAlert | null {
  if (!text || text.trim().length < 10) return null;
  const raw = text.trim();
  const lower = raw.toLowerCase();

  // Must contain monetary indicators (Rs., INR, debited, credited, spent, paid)
  const isFinanceAlert =
    lower.includes("rs") ||
    lower.includes("inr") ||
    lower.includes("debited") ||
    lower.includes("credited") ||
    lower.includes("spent") ||
    lower.includes("paid");

  if (!isFinanceAlert) return null;

  // Extract Amount: e.g. Rs. 450.00, Rs 1,45,000, INR 3249.00
  const amountMatch = raw.match(/(?:(?:rs\.?|inr)\s*([\d,]+(?:\.\d{1,2})?))/i);
  if (!amountMatch) return null;

  const amount = parseFloat(amountMatch[1].replace(/,/g, ""));
  if (isNaN(amount) || amount <= 0) return null;

  // Transaction Type: debit or credit
  const isCredit =
    lower.includes("credited") ||
    lower.includes("refund") ||
    lower.includes("cashback") ||
    lower.includes("received");

  const type: "income" | "expense" = isCredit ? "income" : "expense";

  // Account Tail: e.g. A/C **4821, Card ending 9012
  const accMatch = raw.match(/(?:a\/c|card|acct|acc)(?:\s*(?:no\.?|ending)?\s*[\*Xx]*(\d{3,4}))/i);
  const accountTail = accMatch ? accMatch[1] : undefined;

  // Reference / UTR
  const refMatch = raw.match(/(?:ref(?:\s*no\.?|\:)?\s*(\w+)|upi\s*ref\s*(\w+))/i);
  const referenceNo = refMatch ? (refMatch[1] || refMatch[2]) : `sms_${Date.now()}`;

  // Payment method
  let paymentMethod = "Bank Transfer";
  if (lower.includes("upi")) paymentMethod = "UPI";
  else if (lower.includes("card")) paymentMethod = "Credit/Debit Card";
  else if (lower.includes("neft")) paymentMethod = "NEFT";
  else if (lower.includes("imps")) paymentMethod = "IMPS";
  else if (lower.includes("atm")) paymentMethod = "ATM";

  // Merchant / Beneficiary deduction
  let rawMerchant = "Bank Transaction";
  const toMatch = raw.match(/(?:to|towards|at|for|from|by)\s+([A-Za-z0-9\s\.\&\@\-]+?)(?:\s+on|\s+via|\s+ref|\.|\,|$)/i);
  if (toMatch && toMatch[1]) {
    rawMerchant = toMatch[1].trim();
  }

  const { cleanMerchant, category } = classifyIndianNarration(rawMerchant);

  return {
    id: createId(),
    sender,
    amount,
    type,
    merchant: cleanMerchant,
    category,
    accountTail,
    paymentMethod,
    referenceNo,
    date: new Date().toISOString(),
    rawText: raw,
  };
}

/**
 * Imports parsed SMS alert into store and cloud
 */
export async function importParsedSMSAlert(
  alert: ParsedSMSAlert,
  targetAccountId?: string
): Promise<{ success: boolean; transactionId: string }> {
  const store = useFinanceStore.getState();

  // Match or select best account based on account tail
  let matchedAccount = store.accounts.find(
    (a) => alert.accountTail && a.name.includes(alert.accountTail)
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
  };
}
