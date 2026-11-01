import { Transaction } from "./types";

export type BudgetBucket = "needs" | "wants" | "savings";

export interface BucketAllocation {
  bucket: BudgetBucket;
  displayName: string;
  targetPct: number;
  currentAmount: number;
  actualPct: number;
  status: "optimal" | "warning" | "exceeded";
  color: string;
}

export interface BudgetAllocationReport {
  monthlyIncome: number;
  totalExpenses: number;
  totalSavings: number;
  unassignedCash: number; // Zero-based budgeting metric
  needs: BucketAllocation;
  wants: BucketAllocation;
  savings: BucketAllocation;
  isZeroBasedBalanced: boolean;
  rebalanceAdvice: string;
}

// Category classification mappings
export const NEEDS_CATEGORIES = [
  "housing",
  "rent",
  "groceries",
  "utilities",
  "electricity",
  "water",
  "bills",
  "health",
  "medical",
  "insurance",
  "emi",
  "fuel",
  "transport",
  "commute",
];

export const WANTS_CATEGORIES = [
  "food",
  "dining",
  "restaurant",
  "shopping",
  "entertainment",
  "movie",
  "travel",
  "leisure",
  "hobbies",
  "gadgets",
  "electronics",
  "personal care",
];

export const SAVINGS_CATEGORIES = [
  "investment",
  "sip",
  "stocks",
  "mutual funds",
  "savings",
  "gold",
  "fixed deposit",
  "emergency fund",
];

export function categorizeTransaction(tx: Transaction): BudgetBucket {
  const cat = (tx.category || "").toLowerCase();
  const merchant = (tx.merchant || "").toLowerCase();
  const text = `${cat} ${merchant}`;

  for (const needle of NEEDS_CATEGORIES) {
    if (text.includes(needle)) return "needs";
  }
  for (const needle of SAVINGS_CATEGORIES) {
    if (text.includes(needle)) return "savings";
  }
  // Default non-essential to wants
  return "wants";
}

/**
 * Computes 50/30/20 budget breakdown and Zero-Based Budget (ZBB) reconciliation.
 */
export function calculateBudgetAllocation(
  monthlyIncome = 100000,
  transactions: Transaction[] = []
): BudgetAllocationReport {
  const income = Math.max(1, monthlyIncome);
  let needsAmount = 0;
  let wantsAmount = 0;
  let savingsLoggedAmount = 0;

  for (const tx of transactions) {
    if (tx.type === "expense") {
      const bucket = categorizeTransaction(tx);
      if (bucket === "needs") {
        needsAmount += tx.amount;
      } else if (bucket === "savings") {
        savingsLoggedAmount += tx.amount;
      } else {
        wantsAmount += tx.amount;
      }
    }
  }

  // If user hasn't explicitly logged investments as an expense, residual cashflow is counted towards savings
  const totalExpenses = needsAmount + wantsAmount;
  const residualSavings = Math.max(0, income - totalExpenses);
  const totalSavings = Math.max(savingsLoggedAmount, residualSavings);

  const needsPct = Math.round((needsAmount / income) * 100);
  const wantsPct = Math.round((wantsAmount / income) * 100);
  const savingsPct = Math.round((totalSavings / income) * 100);

  // Zero-based budgeting: every rupee allocated
  const unassignedCash = Math.max(0, income - (needsAmount + wantsAmount + totalSavings));
  const isZeroBasedBalanced = unassignedCash === 0;

  const needsStatus: "optimal" | "warning" | "exceeded" =
    needsPct <= 50 ? "optimal" : needsPct <= 60 ? "warning" : "exceeded";

  const wantsStatus: "optimal" | "warning" | "exceeded" =
    wantsPct <= 30 ? "optimal" : wantsPct <= 38 ? "warning" : "exceeded";

  const savingsStatus: "optimal" | "warning" | "exceeded" =
    savingsPct >= 20 ? "optimal" : savingsPct >= 10 ? "warning" : "exceeded";

  let rebalanceAdvice = "Your 50/30/20 balance is in perfect harmony! Wealth flywheel is active.";
  if (wantsPct > 30) {
    const excessWants = Math.round(income * ((wantsPct - 30) / 100));
    rebalanceAdvice = `Wants are taking ${wantsPct}% of income. Diverting ₹${excessWants.toLocaleString("en-IN")} to SIPs will hit your 20%+ target.`;
  } else if (needsPct > 55) {
    rebalanceAdvice = `Fixed needs consume ${needsPct}% of earnings. Look into refinancing high-interest EMIs or optimizing grocery/utility overhead.`;
  }

  return {
    monthlyIncome: income,
    totalExpenses,
    totalSavings,
    unassignedCash,
    isZeroBasedBalanced,
    rebalanceAdvice,
    needs: {
      bucket: "needs",
      displayName: "Needs (Target: 50%)",
      targetPct: 50,
      currentAmount: needsAmount,
      actualPct: needsPct,
      status: needsStatus,
      color: "#3B82F6", // Blue
    },
    wants: {
      bucket: "wants",
      displayName: "Wants (Target: 30%)",
      targetPct: 30,
      currentAmount: wantsAmount,
      actualPct: wantsPct,
      status: wantsStatus,
      color: "#F43F5E", // Rose / Red
    },
    savings: {
      bucket: "savings",
      displayName: "Savings & SIPs (Target: 20%)",
      targetPct: 20,
      currentAmount: totalSavings,
      actualPct: savingsPct,
      status: savingsStatus,
      color: "#10B981", // Emerald
    },
  };
}

