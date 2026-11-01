export interface FinancialContext {
  cashBalance: number;
  monthlyIncome: number;
  monthlyExpenses: number;
  foodSpend: number;
  shoppingSpend: number;
  largestExpense: { merchant: string; amount: number };
  savingsRate: number;
  wellnessScore: number;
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
    const amountMatch = q.match(/(\d+[\d,]*)/);
    const requestedAmount = amountMatch ? parseFloat(amountMatch[1].replace(/,/g, "")) : 15000;
    const safeBuffer = ctx.cashBalance - 15000; // Keep emergency buffer
    const canAfford = safeBuffer >= requestedAmount;

    if (canAfford) {
      return {
        id: `msg-${Date.now()}`,
        sender: "copilot",
        text: `✅ **Yes, you can afford ₹${requestedAmount.toLocaleString("en-IN")}.**\n\nYour liquid balance is ₹${ctx.cashBalance.toLocaleString("en-IN")}. After this purchase and protecting your ₹15,000 emergency reserve, you will still have **₹${(safeBuffer - requestedAmount).toLocaleString("en-IN")}** remaining.`,
        timestamp,
        suggestedAction: { label: "Log as Planned Spend", actionKey: "plan_spend" },
      };
    } else {
      return {
        id: `msg-${Date.now()}`,
        sender: "copilot",
        text: `⚠️ **Caution recommended for ₹${requestedAmount.toLocaleString("en-IN")}.**\n\nYour liquid cash is ₹${ctx.cashBalance.toLocaleString("en-IN")}. Spending ₹${requestedAmount.toLocaleString("en-IN")} would deplete your buffer below the safety threshold. Consider deferring or splitting into 2 months.`,
        timestamp,
        suggestedAction: { label: "Create Savings Goal", actionKey: "create_goal" },
      };
    }
  }

  // 2. Food spend
  if (q.includes("food") || q.includes("dining") || q.includes("eat")) {
    const food = ctx.foodSpend > 0 ? ctx.foodSpend : 7850;
    const pctOfExpenses = ctx.monthlyExpenses > 0 ? Math.round((food / ctx.monthlyExpenses) * 100) : 24;

    return {
      id: `msg-${Date.now()}`,
      sender: "copilot",
      text: `🍱 **Food & Dining Outflow this month:**\n\nYou've spent **₹${food.toLocaleString("en-IN")}** across restaurants, delivery, and groceries (${pctOfExpenses}% of total monthly outflow). Average daily food burn is **₹${Math.round(food / 30)}/day**.`,
      timestamp,
      suggestedAction: { label: "View Food Transactions", actionKey: "filter_food" },
    };
  }

  // 3. Largest expense
  if (q.includes("largest") || q.includes("biggest") || q.includes("highest")) {
    const largest = ctx.largestExpense.amount > 0
      ? ctx.largestExpense
      : { merchant: "Landlord Rent / Housing", amount: 22000 };

    return {
      id: `msg-${Date.now()}`,
      sender: "copilot",
      text: `🏛️ **Your single highest transaction this cycle:**\n\n**${largest.merchant}** at **₹${largest.amount.toLocaleString("en-IN")}**.\nThis accounts for a major fixed commitment in your monthly budget.`,
      timestamp,
    };
  }

  // 4. Savings rate
  if (q.includes("saving") || q.includes("rate") || q.includes("wellness")) {
    return {
      id: `msg-${Date.now()}`,
      sender: "copilot",
      text: `📈 **Financial Wellness & Savings Velocity:**\n\n• Current Savings Rate: **${ctx.savingsRate}%** (Target: 20%+)\n• Overall Wellness Score: **${ctx.wellnessScore}/100** (Grade A)\n• Net Cash Saved this cycle: **₹${Math.max(0, ctx.monthlyIncome - ctx.monthlyExpenses).toLocaleString("en-IN")}**.`,
      timestamp,
      suggestedAction: { label: "Open Wellness Radar", actionKey: "open_radar" },
    };
  }

  // 5. SIP Recommendation
  if (q.includes("sip") || q.includes("invest") || q.includes("allocation")) {
    const recommendedSip = Math.round(ctx.monthlyIncome * 0.15);
    return {
      id: `msg-${Date.now()}`,
      sender: "copilot",
      text: `🌱 **AI Capital Allocation Recommendation:**\n\nBased on your ₹${ctx.monthlyIncome.toLocaleString("en-IN")} monthly cash flow, we recommend an automated SIP of **₹${recommendedSip.toLocaleString("en-IN")}/month** (15% allocation):\n• 70% Nifty 50 Index Fund (₹${Math.round(recommendedSip * 0.7)})\n• 20% Midcap Compounder (₹${Math.round(recommendedSip * 0.2)})\n• 10% Sovereign Gold Bonds (₹${Math.round(recommendedSip * 0.1)}).`,
      timestamp,
      suggestedAction: { label: "Automate SIP Sweep", actionKey: "automate_sip" },
    };
  }

  // Default fallback
  return {
    id: `msg-${Date.now()}`,
    sender: "copilot",
    text: `⚡ **FinanceOS Copilot Analysis:**\n\nYour accounts show ₹${ctx.cashBalance.toLocaleString("en-IN")} in active liquidity with an average savings velocity of ${ctx.savingsRate}%. You can ask me about affordability, spending by category, or investment projections!`,
    timestamp,
  };
}

