import { Transaction } from "./types";

export interface MerchantRewardRule {
  merchantKey: string;
  displayName: string;
  category: string;
  bestCardName: string;
  bestCardCashbackPct: number;
  alternateCardName?: string;
  alternateCashbackPct?: number;
  tip: string;
}

export const KNOWN_MERCHANT_RULES: Record<string, MerchantRewardRule> = {
  swiggy: {
    merchantKey: "swiggy",
    displayName: "Swiggy",
    category: "Food & Dining",
    bestCardName: "HDFC Swiggy Card",
    bestCardCashbackPct: 10,
    alternateCardName: "Airtel Axis Bank",
    alternateCashbackPct: 10,
    tip: "Get 10% cashback on Swiggy food orders & Instamart.",
  },
  zomato: {
    merchantKey: "zomato",
    displayName: "Zomato",
    category: "Food & Dining",
    bestCardName: "HSBC Live+ Card",
    bestCardCashbackPct: 10,
    alternateCardName: "SBI Cashback Card",
    alternateCashbackPct: 5,
    tip: "10% dining cashback up to ₹1,000 per month.",
  },
  amazon: {
    merchantKey: "amazon",
    displayName: "Amazon India",
    category: "Shopping",
    bestCardName: "Amazon Pay ICICI",
    bestCardCashbackPct: 5,
    alternateCardName: "SBI Cashback Card",
    alternateCashbackPct: 5,
    tip: "Unlimited 5% statement credit with zero annual fee.",
  },
  flipkart: {
    merchantKey: "flipkart",
    displayName: "Flipkart",
    category: "Shopping",
    bestCardName: "Flipkart Axis Bank",
    bestCardCashbackPct: 5,
    alternateCardName: "SBI Cashback Card",
    alternateCashbackPct: 5,
    tip: "Flat 5% direct cashback credited to next month statement.",
  },
  uber: {
    merchantKey: "uber",
    displayName: "Uber",
    category: "Travel & Transport",
    bestCardName: "Axis Airtel / Standard Chartered Smart",
    bestCardCashbackPct: 5,
    tip: "Use 5% online cash back cards on Uber wallet reloads.",
  },
  blinkit: {
    merchantKey: "blinkit",
    displayName: "Blinkit",
    category: "Groceries",
    bestCardName: "HSBC Live+ / Tata Neu Infinity",
    bestCardCashbackPct: 10,
    tip: "Instant grocery delivery offers 10% reward value.",
  },
  bigbasket: {
    merchantKey: "bigbasket",
    displayName: "BigBasket",
    category: "Groceries",
    bestCardName: "Tata Neu Infinity",
    bestCardCashbackPct: 10,
    tip: "Earn 10% NeuCoins on all BB orders with Tata Pay.",
  },
};

export interface MerchantSpendSummary {
  merchantKey: string;
  displayName: string;
  totalSpent: number;
  transactionCount: number;
  bestCardName: string;
  bestCashbackPct: number;
  potentialCashback: number;
  tip: string;
}

export interface CashbackAuditReport {
  totalAnalyzedSpend: number;
  totalPotentialCashback: number;
  topMerchants: MerchantSpendSummary[];
  optimizationTip: string;
}

/**
 * Analyzes transaction history to find key merchants and calculate missed cashback.
 */
export function analyzeMerchantCashback(transactions: Transaction[]): CashbackAuditReport {
  const merchantTotals: Record<string, { total: number; count: number; name: string }> = {};

  for (const tx of transactions) {
    if (tx.type !== "expense") continue;

    const rawMerchant = (tx.merchant || tx.category || "").toLowerCase();
    let matchedKey: string | null = null;

    for (const key of Object.keys(KNOWN_MERCHANT_RULES)) {
      if (rawMerchant.includes(key)) {
        matchedKey = key;
        break;
      }
    }

    if (matchedKey) {
      if (!merchantTotals[matchedKey]) {
        merchantTotals[matchedKey] = {
          total: 0,
          count: 0,
          name: KNOWN_MERCHANT_RULES[matchedKey].displayName,
        };
      }
      merchantTotals[matchedKey].total += tx.amount;
      merchantTotals[matchedKey].count += 1;
    }
  }

  const summaries: MerchantSpendSummary[] = [];
  let totalSpend = 0;
  let totalCashback = 0;

  for (const [key, data] of Object.entries(merchantTotals)) {
    const rule = KNOWN_MERCHANT_RULES[key];
    const potential = Math.round((data.total * rule.bestCardCashbackPct) / 100);

    totalSpend += data.total;
    totalCashback += potential;

    summaries.push({
      merchantKey: key,
      displayName: rule.displayName,
      totalSpent: data.total,
      transactionCount: data.count,
      bestCardName: rule.bestCardName,
      bestCashbackPct: rule.bestCardCashbackPct,
      potentialCashback: potential,
      tip: rule.tip,
    });
  }

  // Sort by highest potential cashback
  summaries.sort((a, b) => b.potentialCashback - a.potentialCashback);

  const topPick = summaries[0];
  const optimizationTip = topPick
    ? `Switch to ${topPick.bestCardName} on ${topPick.displayName} to capture ₹${topPick.potentialCashback.toLocaleString("en-IN")} in cashback!`
    : "Shop using dedicated 5%-10% cashback credit cards to maximize savings.";

  return {
    totalAnalyzedSpend: totalSpend,
    totalPotentialCashback: totalCashback,
    topMerchants: summaries,
    optimizationTip,
  };
}
