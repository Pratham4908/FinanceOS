import { Transaction } from "./types";
import { createId } from "./id";
import { useFinanceStore } from "./store";
import { saveTransaction } from "./cloud";

export interface TransactionCandidate {
  date: string;
  rawNarration: string;
  cleanMerchant: string;
  category: string;
  amount: number;
  type: "income" | "expense";
  paymentMethod: string;
  referenceNo?: string;
}

export interface ParsedStatementResult {
  detectedBank: string;
  totalTransactions: number;
  totalDebits: number;
  totalCredits: number;
  dateRange: { start?: string; end?: string };
  transactions: TransactionCandidate[];
}

/**
 * Intelligent categorization and merchant extraction for Indian bank narrations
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

  // Food & Dining
  if (lower.includes("swiggy")) return { cleanMerchant: "Swiggy", category: "Food", paymentMethod };
  if (lower.includes("zomato")) return { cleanMerchant: "Zomato", category: "Food", paymentMethod };
  if (lower.includes("starbucks") || lower.includes("cafe coffee day") || lower.includes("mcdonald")) {
    return { cleanMerchant: "Cafe & Dining", category: "Food", paymentMethod };
  }

  // Shopping & E-Commerce
  if (lower.includes("amazon")) return { cleanMerchant: "Amazon India", category: "Shopping", paymentMethod };
  if (lower.includes("flipkart")) return { cleanMerchant: "Flipkart", category: "Shopping", paymentMethod };
  if (lower.includes("myntra") || lower.includes("ajio") || lower.includes("zara")) {
    return { cleanMerchant: "Fashion Apparel", category: "Shopping", paymentMethod };
  }

  // Travel & Commute
  if (lower.includes("uber")) return { cleanMerchant: "Uber", category: "Transport", paymentMethod };
  if (lower.includes("ola cabs") || lower.includes("olacabs")) return { cleanMerchant: "Ola Cabs", category: "Transport", paymentMethod };
  if (lower.includes("makemytrip") || lower.includes("irctc") || lower.includes("indigo")) {
    return { cleanMerchant: "Travel & Transit", category: "Travel", paymentMethod };
  }

  // Utilities & Bills
  if (lower.includes("airtel") || lower.includes("jio") || lower.includes("vi telecom")) {
    return { cleanMerchant: "Telecom & Internet", category: "Bills", paymentMethod };
  }
  if (lower.includes("electricity") || lower.includes("bescom") || lower.includes("tata power") || lower.includes("adani")) {
    return { cleanMerchant: "Electricity Bill", category: "Bills", paymentMethod };
  }
  if (lower.includes("bbps") || lower.includes("billpay")) {
    return { cleanMerchant: "Utility BillPay", category: "Bills", paymentMethod };
  }

  // Investments & SIPs
  if (lower.includes("zerodha") || lower.includes("groww") || lower.includes("angel one")) {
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
  if (lower.includes("hotstar") || lower.includes("prime video") || lower.includes("apple.com")) {
    return { cleanMerchant: "Digital Subscription", category: "Subscriptions", paymentMethod };
  }

  // Loans & EMIs
  if (lower.includes("emi ") || lower.includes("loan debit") || lower.includes("home loan") || lower.includes("car loan")) {
    return { cleanMerchant: "Loan EMI", category: "Loans & EMI", paymentMethod };
  }

  // Clean raw UPI narration e.g. "UPI/421980/DR/john@okaxis/Payment" -> "john@okaxis"
  if (text.startsWith("UPI/") || text.startsWith("upi/")) {
    const parts = text.split("/");
    if (parts.length >= 4) {
      const vpa = parts[3];
      return { cleanMerchant: vpa, category: "UPI Transfer", paymentMethod: "UPI" };
    }
  }

  // Generic fallback: first 32 chars clean
  const clean = text.replace(/[^a-zA-Z0-9\s-]/g, " ").trim().substring(0, 32);
  return { cleanMerchant: clean || "General Transaction", category: "Other", paymentMethod };
}

/**
 * Parses Indian Bank Statement text or CSV
 */
export function parseBankStatement(content: string): ParsedStatementResult {
  const lines = (content || "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const candidates: TransactionCandidate[] = [];
  let detectedBank = "Indian Bank (Statement)";
  const lowerContent = content.toLowerCase();

  if (lowerContent.includes("hdfc bank")) detectedBank = "HDFC Bank";
  else if (lowerContent.includes("state bank of india") || lowerContent.includes("sbi")) detectedBank = "State Bank of India";
  else if (lowerContent.includes("icici bank")) detectedBank = "ICICI Bank";
  else if (lowerContent.includes("axis bank")) detectedBank = "Axis Bank";
  else if (lowerContent.includes("kotak")) detectedBank = "Kotak Mahindra Bank";

  for (const line of lines) {
    // 1. Check for date
    const dateMatch = line.match(/\b(\d{1,2}[\/\-](?:\d{1,2}|[A-Za-z]{3})[\/\-]\d{2,4})\b/);
    if (!dateMatch) continue;

    const rawDate = dateMatch[1];
    let parsedIsoDate = new Date().toISOString();
    try {
      const d = new Date(rawDate.replace(/-/g, "/"));
      if (!isNaN(d.getTime())) {
        parsedIsoDate = d.toISOString();
      }
    } catch {}

    // Check if line is CSV / Delimited (contains commas)
    if (line.includes(",")) {
      const cols = line.split(",").map((c) => c.trim());
      if (cols.length >= 3) {
        // Date is usually col 0 or 1
        const narration = cols.find((c) => c !== rawDate && isNaN(Number(c.replace(/,/g, "")))) || cols[1] || "";
        
        // Find monetary numbers with decimal or non-zero amount in columns
        const numCols = cols
          .map((c) => parseFloat(c.replace(/,/g, "")))
          .filter((n) => !isNaN(n));

        // Usually: [withdrawal, deposit, balance]
        let amount = 0;
        let isCredit = false;

        if (cols.length >= 4) {
          const colWithdrawal = parseFloat(cols[2].replace(/,/g, "")) || 0;
          const colDeposit = parseFloat(cols[3].replace(/,/g, "")) || 0;

          if (colDeposit > 0) {
            amount = colDeposit;
            isCredit = true;
          } else if (colWithdrawal > 0) {
            amount = colWithdrawal;
            isCredit = false;
          }
        }

        if (amount === 0) {
          const validAmounts = numCols.filter((n) => n > 0 && n < 10000000);
          if (validAmounts.length > 0) {
            amount = validAmounts[0];
            const lowerLine = line.toLowerCase();
            isCredit = lowerLine.includes(" cr") || lowerLine.includes("credit") || lowerLine.includes("deposit");
          }
        }

        if (amount > 0) {
          const { cleanMerchant, category, paymentMethod } = classifyIndianNarration(narration);
          candidates.push({
            date: parsedIsoDate,
            rawNarration: narration || "Statement Entry",
            cleanMerchant,
            category,
            amount,
            type: isCredit ? "income" : "expense",
            paymentMethod,
            referenceNo: `stmt_${Date.now()}_${candidates.length}`,
          });
          continue;
        }
      }
    }

    // 2. Fallback for freeform/non-CSV text lines
    const lineWithoutDate = line.replace(rawDate, " ");
    const decimalMatches = lineWithoutDate.match(/\b\d{1,3}(?:,\d{2,3})*\.\d{2}\b/g);
    if (!decimalMatches || decimalMatches.length === 0) continue;

    const validAmounts = decimalMatches
      .map((n) => parseFloat(n.replace(/,/g, "")))
      .filter((n) => n > 0 && n < 10000000);

    if (validAmounts.length === 0) continue;

    const amount = validAmounts[0];
    const lowerLine = line.toLowerCase();
    const isCredit =
      lowerLine.includes(" cr") ||
      lowerLine.includes("/cr/") ||
      lowerLine.includes("credit") ||
      lowerLine.includes("deposit");

    const cleanLine = lineWithoutDate
      .replace(/[0-9,]+\.[0-9]{2}/g, "")
      .replace(/\s+/g, " ")
      .trim();

    const { cleanMerchant, category, paymentMethod } = classifyIndianNarration(cleanLine);

    candidates.push({
      date: parsedIsoDate,
      rawNarration: cleanLine || "Statement Entry",
      cleanMerchant,
      category,
      amount,
      type: isCredit ? "income" : "expense",
      paymentMethod,
      referenceNo: `stmt_${Date.now()}_${candidates.length}`,
    });
  }

  const totalDebits = candidates
    .filter((c) => c.type === "expense")
    .reduce((sum, c) => sum + c.amount, 0);

  const totalCredits = candidates
    .filter((c) => c.type === "income")
    .reduce((sum, c) => sum + c.amount, 0);

  return {
    detectedBank,
    totalTransactions: candidates.length,
    totalDebits,
    totalCredits,
    dateRange: {
      start: candidates[candidates.length - 1]?.date,
      end: candidates[0]?.date,
    },
    transactions: candidates,
  };
}

/**
 * Imports extracted statement transactions into store and Supabase cloud
 */
export async function importParsedStatement(
  accountId: string,
  candidates: TransactionCandidate[]
): Promise<{ importedCount: number }> {
  const store = useFinanceStore.getState();
  let importedCount = 0;

  for (const c of candidates) {
    const txn: Transaction = {
      id: createId(),
      accountId,
      amount: c.amount,
      type: c.type,
      category: c.category,
      merchant: c.cleanMerchant,
      paymentMethod: c.paymentMethod,
      date: c.date,
      source: "sync",
      externalId: c.referenceNo || `stmt_${Date.now()}_${Math.random()}`,
    };


    await store.addTransaction(txn);
    void saveTransaction(txn).catch(() => {});
    importedCount++;
  }

  return { importedCount };
}
