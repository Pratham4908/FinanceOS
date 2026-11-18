export interface FinancialContext {
  cashBalance: number;
  monthlyIncome: number;
  monthlyExpenses: number;
  foodSpend: number;
  shoppingSpend: number;
  largestExpense: { merchant: string; amount: number };
  savingsRate: number;
  wellnessScore: number;
  accountsCount?: number;
  monthlyIncomeCount?: number;
  monthlyExpenseCount?: number;
}

export interface CopilotMessage {
  id: string;
  sender: "user" | "copilot";
  text: string;
  timestamp: string;
  suggestedAction?: { label: string; actionKey: string };
}

export const COPILOT_SUGGESTION_CHIPS = [
  "Can I afford a ₹15,000 spend?",
  "How much spent on Food?",
  "What is my largest expense?",
  "What is my savings rate?",
  "Recommend SIP allocation",
];

export function answerFinancialQuery(
  query: string,
  ctx: FinancialContext
): CopilotMessage {
  const q = query.toLowerCase().trim();
  const timestamp = new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });

  // 1. Can I afford
  if (q.includes("afford") || q.includes("buy")) {
    if (!ctx.accountsCount) {
      return {
        id: `msg-${Date.now()}`,
        sender: "copilot",
        text: "I can't estimate this from the current ledger because no account balance is available. Add an account and keep its balance up to date first.",
        timestamp,
      };
    }
    const amountMatch = q.match(/(\d+[\d,]*)/);
    const requestedAmount = amountMatch ? parseFloat(amountMatch[1].replace(/,/g, "")) : 15000;
    const safeBuffer = ctx.cashBalance - 15000; // Keep emergency buffer
    const canAfford = safeBuffer >= requestedAmount;

    if (canAfford) {
      return {
        id: `msg-${Date.now()}`,
        sender: "copilot",
        text: `Based on the saved liquid balance of ₹${ctx.cashBalance.toLocaleString("en-IN")} and a fixed ₹15,000 reserve, this purchase would leave approximately ₹${(safeBuffer - requestedAmount).toLocaleString("en-IN")} above that reserve. This is a simple ledger calculation, not financial advice.`,
        timestamp,
        suggestedAction: { label: "View Transactions", actionKey: "transactions" },
      };
    } else {
      return {
        id: `msg-${Date.now()}`,
        sender: "copilot",
        text: `With the saved liquid balance of ₹${ctx.cashBalance.toLocaleString("en-IN")} and a fixed ₹15,000 reserve, spending ₹${requestedAmount.toLocaleString("en-IN")} would reduce the balance below that reserve. This calculation does not include bills or account data missing from your ledger.`,
        timestamp,
        suggestedAction: { label: "Open Goals", actionKey: "goals" },
      };
    }
  }

  // 2. Food spend
  if (q.includes("food") || q.includes("dining") || q.includes("eat")) {
    const food = ctx.foodSpend;
    if (food <= 0) {
      return {
        id: `msg-${Date.now()}`,
        sender: "copilot",
        text: "No Food-category expenses are recorded for the current month in this app.",
        timestamp,
        suggestedAction: { label: "View Transactions", actionKey: "transactions" },
      };
    }
    const pctOfExpenses = ctx.monthlyExpenses > 0 ? Math.round((food / ctx.monthlyExpenses) * 100) : 0;

    return {
      id: `msg-${Date.now()}`,
      sender: "copilot",
      text: `🍱 **Food & Dining Outflow this month:**\n\nYou've spent **₹${food.toLocaleString("en-IN")}** across restaurants, delivery, and groceries (${pctOfExpenses}% of total monthly outflow). Average daily food burn is **₹${Math.round(food / 30)}/day**.`,
      timestamp,
      suggestedAction: { label: "View Transactions", actionKey: "transactions" },
    };
  }

  // 3. Largest expense
  if (q.includes("largest") || q.includes("biggest") || q.includes("highest")) {
    const largest = ctx.largestExpense;
    if (largest.amount <= 0) {
      return {
        id: `msg-${Date.now()}`,
        sender: "copilot",
        text: "No expense transactions are recorded for the current month in this app.",
        timestamp,
        suggestedAction: { label: "View Transactions", actionKey: "transactions" },
      };
    }

    return {
      id: `msg-${Date.now()}`,
      sender: "copilot",
      text: `🏛️ **Your single highest transaction this cycle:**\n\n**${largest.merchant}** at **₹${largest.amount.toLocaleString("en-IN")}**.\nThis accounts for a major fixed commitment in your monthly budget.`,
      timestamp,
    };
  }

  // 4. Savings rate
  if (q.includes("saving") || q.includes("rate") || q.includes("wellness")) {
    if (!ctx.monthlyIncomeCount) {
      return {
        id: `msg-${Date.now()}`,
        sender: "copilot",
        text: "No income transactions are recorded for the current month, so a savings rate is not available from this ledger.",
        timestamp,
        suggestedAction: { label: "View Transactions", actionKey: "transactions" },
      };
    }
    return {
      id: `msg-${Date.now()}`,
      sender: "copilot",
      text: `Savings rate from the records saved this month: **${ctx.savingsRate.toFixed(1)}%**.\n\nRecorded income: ₹${ctx.monthlyIncome.toLocaleString("en-IN")} · Recorded expenses: ₹${ctx.monthlyExpenses.toLocaleString("en-IN")} · Difference: ₹${(ctx.monthlyIncome - ctx.monthlyExpenses).toLocaleString("en-IN")}. This excludes bills or records missing from the ledger.`,
      timestamp,
      suggestedAction: { label: "Open Health Summary", actionKey: "health" },
    };
  }

  // 5. SIP Recommendation
  if (q.includes("sip") || q.includes("invest") || q.includes("allocation")) {
    if (!ctx.monthlyIncomeCount) {
      return {
        id: `msg-${Date.now()}`,
        sender: "copilot",
        text: "No income transactions are recorded for the current month, so I can't calculate an example allocation from your ledger.",
        timestamp,
        suggestedAction: { label: "View Transactions", actionKey: "transactions" },
      };
    }
    const recommendedSip = Math.round(ctx.monthlyIncome * 0.15);
    return {
      id: `msg-${Date.now()}`,
      sender: "copilot",
      text: `An illustrative 15% allocation of the ₹${ctx.monthlyIncome.toLocaleString("en-IN")} income recorded this month is ₹${recommendedSip.toLocaleString("en-IN")}. This is only arithmetic from your ledger; it does not assess your goals, risk tolerance, or suitability and does not set up an investment.`,
      timestamp,
      suggestedAction: { label: "Review Investments", actionKey: "investments" },
    };
  }

  // Default fallback
  if (!ctx.accountsCount) {
    return {
      id: `msg-${Date.now()}`,
      sender: "copilot",
      text: "No account records are available in this app yet. Add accounts and transactions, then ask again.",
      timestamp,
    };
  }
  return {
    id: `msg-${Date.now()}`,
    sender: "copilot",
    text: `⚡ **FinanceOS Copilot Analysis:**\n\nYour accounts show ₹${ctx.cashBalance.toLocaleString("en-IN")} in active liquidity with an average savings velocity of ${ctx.savingsRate}%. You can ask me about affordability, spending by category, or investment projections!`,
    timestamp,
  };
}

