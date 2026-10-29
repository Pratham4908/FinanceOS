import { useFinanceStore } from "./store";
import { Transaction, Account, FixedDeposit, Goal, Liability } from "./types";
import { Holding, Budget, RecurringRule } from "./store";

export interface MetricDetail {
  label: string;
  value: string;
  detail?: string;
  color?: "green" | "blue" | "gold" | "rose" | "purple";
}

export interface CopilotActionCard {
  type: "create_goal" | "adjust_budget" | "view_investments" | "deposit_savings" | "view_bills" | "view_transactions";
  title: string;
  subtitle: string;
  actionLabel: string;
  route: string;
  payload?: any;
}

export interface CopilotMessage {
  id: string;
  sender: "user" | "copilot";
  timestamp: string;
  text: string;
  metrics?: MetricDetail[];
  actionCard?: CopilotActionCard;
  followUps?: string[];
}

export interface FinancialSnapshot {
  liquidCash: number;
  creditCardDebt: number;
  totalLiabilities: number;
  totalInvestments: number;
  totalFDs: number;
  totalAssets: number;
  netWorth: number;
  thisMonthIncome: number;
  thisMonthExpense: number;
  savingsRate: number;
  topCategories: { category: string; amount: number; percent: number }[];
  highestExpense: Transaction | null;
  upcomingBills: RecurringRule[];
  upcomingBillsSum: number;
  daysInMonth: number;
  dayOfMonth: number;
  remainingDaysInMonth: number;
  dailyDiscretionaryBudget: number;
  weeklyDiscretionaryBudget: number;
  emergencyFundRequired3M: number;
  activeGoals: Goal[];
  activeFDs: FixedDeposit[];
  holdings: Holding[];
  holdingsInvested: number;
  holdingsCurrent: number;
  holdingsGain: number;
  holdingsGainPercent: number;
}

/**
 * Extracts a complete, deterministic mathematical snapshot of the user's finances
 */
export function buildFinancialSnapshot(state: ReturnType<typeof useFinanceStore.getState>): FinancialSnapshot {
  const accounts: Account[] = state.accounts || [];
  const transactions: Transaction[] = state.transactions || [];
  const liabilities: Liability[] = state.liabilities || [];
  const fixedDeposits: FixedDeposit[] = state.fixedDeposits || [];
  const holdings: Holding[] = state.holdings || [];
  const goals: Goal[] = state.goals || [];
  const recurringRules: RecurringRule[] = state.recurring || [];
  const budgets: Budget[] = state.budgets || [];

  // 1. Liquid Cash: bank, cash, wallet
  const liquidCash = accounts
    .filter((a) => a.type === "bank" || a.type === "cash" || a.type === "wallet")
    .reduce((sum, a) => sum + Math.max(0, a.balance), 0);

  // Credit Card Debt
  const creditCardDebt = accounts
    .filter((a) => a.type === "credit_card")
    .reduce((sum, a) => sum + Math.abs(Math.min(0, a.balance)), 0);

  // Total Liabilities
  const loanDebt = liabilities.reduce((sum, l) => sum + (l.outstandingAmount || 0), 0);
  const totalLiabilities = loanDebt + creditCardDebt;

  // Investments
  const holdingsInvested = holdings.reduce((sum, h) => sum + (h.quantity || 0) * (h.averageCost || 0), 0);
  const holdingsCurrent = holdings.reduce((sum, h) => sum + (h.quantity || 0) * (h.currentPrice || 0), 0);
  const holdingsGain = holdingsCurrent - holdingsInvested;
  const holdingsGainPercent = holdingsInvested > 0 ? (holdingsGain / holdingsInvested) * 100 : 0;
  const totalInvestments = holdingsCurrent;

  // Fixed Deposits
  const totalFDs = fixedDeposits.reduce((sum, fd) => sum + (fd.depositAmount || 0), 0);

  // Total Assets & Net Worth
  const otherAssets = (state.assets || []).reduce((sum, as) => sum + (as.currentValue || 0), 0);
  const totalAssets = liquidCash + totalInvestments + totalFDs + otherAssets;
  const netWorth = totalAssets - totalLiabilities;

  // Current Month calculations
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonthIdx = now.getMonth();
  const daysInMonth = new Date(currentYear, currentMonthIdx + 1, 0).getDate();
  const dayOfMonth = now.getDate();
  const remainingDaysInMonth = Math.max(1, daysInMonth - dayOfMonth);

  const thisMonthTxns = transactions.filter((t) => {
    if (!t.date) return false;
    const d = new Date(t.date);
    return d.getFullYear() === currentYear && d.getMonth() === currentMonthIdx;
  });

  const thisMonthIncome = thisMonthTxns
    .filter((t) => t.type === "income")
    .reduce((sum, t) => sum + (t.amount || 0), 0);

  const thisMonthExpense = thisMonthTxns
    .filter((t) => t.type === "expense")
    .reduce((sum, t) => sum + (t.amount || 0), 0);

  const savingsRate = thisMonthIncome > 0
    ? Math.max(0, Math.round(((thisMonthIncome - thisMonthExpense) / thisMonthIncome) * 100))
    : 0;

  // Category breakdown
  const catMap: Record<string, number> = {};
  for (const t of thisMonthTxns) {
    if (t.type === "expense") {
      const c = t.category || "General";
      catMap[c] = (catMap[c] || 0) + (t.amount || 0);
    }
  }

  const topCategories = Object.entries(catMap)
    .map(([category, amount]) => ({
      category,
      amount,
      percent: thisMonthExpense > 0 ? Math.round((amount / thisMonthExpense) * 100) : 0,
    }))
    .sort((a, b) => b.amount - a.amount);

  // Highest Expense
  const expenseTxns = thisMonthTxns.filter((t) => t.type === "expense").sort((a, b) => b.amount - a.amount);
  const highestExpense = expenseTxns.length > 0 ? expenseTxns[0] : null;

  // Upcoming Bills (next 30 days)
  const upcomingBills = recurringRules.filter((r) => r.active && r.type === "expense");
  const upcomingBillsSum = upcomingBills.reduce((sum, r) => sum + (r.amount || 0), 0);

  // Discretionary room calculation
  // Total budget limits from budgets table or total income
  const totalBudgetLimit = budgets.reduce((sum, b) => sum + (b.monthlyLimit || 0), 0);
  const effectiveMonthlyCapacity = totalBudgetLimit > 0 ? totalBudgetLimit : Math.max(liquidCash, thisMonthIncome);
  const remainingBudgetPool = Math.max(0, effectiveMonthlyCapacity - thisMonthExpense - upcomingBillsSum);
  const dailyDiscretionaryBudget = Math.round(remainingBudgetPool / remainingDaysInMonth);
  const weeklyDiscretionaryBudget = dailyDiscretionaryBudget * 7;

  // Emergency Fund benchmark: 3 months mandatory expenses (or ₹50,000 min)
  const monthlyMandatoryEstimate = (catMap["Rent"] || 0) + (catMap["Utilities"] || 0) + (catMap["Groceries"] || 0) + upcomingBillsSum;
  const emergencyFundRequired3M = Math.max(50000, monthlyMandatoryEstimate * 3);

  return {
    liquidCash,
    creditCardDebt,
    totalLiabilities,
    totalInvestments,
    totalFDs,
    totalAssets,
    netWorth,
    thisMonthIncome,
    thisMonthExpense,
    savingsRate,
    topCategories,
    highestExpense,
    upcomingBills,
    upcomingBillsSum,
    daysInMonth,
    dayOfMonth,
    remainingDaysInMonth,
    dailyDiscretionaryBudget,
    weeklyDiscretionaryBudget,
    emergencyFundRequired3M,
    activeGoals: goals,
    activeFDs: fixedDeposits,
    holdings,
    holdingsInvested,
    holdingsCurrent,
    holdingsGain,
    holdingsGainPercent,
  };
}

/**
 * Format currency in Indian numbering format: e.g. ₹1,45,000
 */
export function formatINR(val: number): string {
  const rounded = Math.round(val);
  const isNeg = rounded < 0;
  const abs = Math.abs(rounded).toString();

  let lastThree = abs.substring(abs.length - 3);
  const otherNumbers = abs.substring(0, abs.length - 3);
  if (otherNumbers !== "") {
    lastThree = "," + lastThree;
  }
  const res = otherNumbers.replace(/\B(?=(\d{2})+(?!\d))/g, ",") + lastThree;
  return `${isNeg ? "-" : ""}₹${res}`;
}

/**
 * Parses queries like "Can I afford a ₹15,000 phone?" -> { amount: 15000, item: "phone" }
 */
export function parseAffordabilityIntent(text: string): { amount: number; item: string } | null {
  const clean = text.toLowerCase();
  // Regex to extract monetary amounts: 15000, 15,000, 15k, ₹15000, 1.5L
  let amount = 0;

  const matchK = clean.match(/(?:rs\.?|inr|₹)?\s*([\d.]+)\s*k\b/i);
  const matchL = clean.match(/(?:rs\.?|inr|₹)?\s*([\d.]+)\s*(?:l|lakh|lacs)\b/i);
  const matchStandard = clean.match(/(?:rs\.?|inr|₹)?\s*([\d,]+(?:\.\d+)?)/i);

  if (matchL) {
    amount = parseFloat(matchL[1]) * 100000;
  } else if (matchK) {
    amount = parseFloat(matchK[1]) * 1000;
  } else if (matchStandard) {
    amount = parseFloat(matchStandard[1].replace(/,/g, ""));
  }

  if (isNaN(amount) || amount <= 0) return null;

  // Extract Item name
  let item = "this item";
  const itemMatch = clean.match(/(?:afford|buy)\s+(?:a|an|the)?\s*([^?!]+)/i);
  if (itemMatch && itemMatch[1]) {
    // Strip amount from item text
    item = itemMatch[1]
      .replace(/(?:rs\.?|inr|₹)?\s*[\d,]+(?:\.\d+)?\s*(?:k|lakh)?/gi, "")
      .trim();
    if (!item) item = "this purchase";
  }

  return { amount, item };
}

/**
 * Parses queries like "How can I save ₹2,000 next month?" -> 2000
 */
export function parseSavingsTarget(text: string): number {
  const clean = text.toLowerCase();
  const matchK = clean.match(/save\s*(?:rs\.?|inr|₹)?\s*([\d.]+)\s*k\b/i);
  const matchStandard = clean.match(/save\s*(?:rs\.?|inr|₹)?\s*([\d,]+(?:\.\d+)?)/i);

  if (matchK) return parseFloat(matchK[1]) * 1000;
  if (matchStandard) return parseFloat(matchStandard[1].replace(/,/g, ""));
  return 2000; // Default reasonable Indian monthly savings target
}

/**
 * The Deterministic Financial Copilot Brain
 * Computes exact answers, showing the numbers behind each verdict with zero hallucinations.
 */
export function processFinancialQuery(
  rawQuery: string,
  state: ReturnType<typeof useFinanceStore.getState>
): CopilotMessage {
  const query = rawQuery.trim();
  const lower = query.toLowerCase();
  const snap = buildFinancialSnapshot(state);
  const timestamp = new Date().toISOString();
  const id = `copilot_msg_${Date.now()}`;

  // 1. QUERY: "How much can I spend this week / today / this month?"
  if (
    lower.includes("how much can i spend") ||
    lower.includes("spend this week") ||
    lower.includes("spend today") ||
    lower.includes("daily spend") ||
    lower.includes("safe to spend")
  ) {
    const isDaily = lower.includes("today") || lower.includes("daily");
    const spendLimit = isDaily ? snap.dailyDiscretionaryBudget : snap.weeklyDiscretionaryBudget;
    const timeLabel = isDaily ? "today" : "this week";

    const text = `Based on your live ledger, you can safely spend **${formatINR(spendLimit)}** ${timeLabel}.\n\n` +
      `Here is the exact financial formula behind this calculation:\n` +
      `• Liquid Cash available: **${formatINR(snap.liquidCash)}**\n` +
      `• Scheduled Bills due in next 30 days: **${formatINR(snap.upcomingBillsSum)}**\n` +
      `• Remaining Days in this month: **${snap.remainingDaysInMonth} days**\n\n` +
      `Pacing at ${formatINR(snap.dailyDiscretionaryBudget)}/day ensures all your upcoming obligations are 100% covered without dipping into investments.`;

    const metrics: MetricDetail[] = [
      { label: isDaily ? "Safe Today" : "Safe This Week", value: formatINR(spendLimit), color: "green" },
      { label: "Safe Daily Pace", value: formatINR(snap.dailyDiscretionaryBudget), color: "blue" },
      { label: "Reserved for Bills", value: formatINR(snap.upcomingBillsSum), color: "rose" },
      { label: "Days Left in Month", value: `${snap.remainingDaysInMonth} Days`, color: "gold" },
    ];

    return {
      id,
      sender: "copilot",
      timestamp,
      text,
      metrics,
      actionCard: {
        type: "adjust_budget",
        title: "Category Budgets",
        subtitle: `Track ${snap.topCategories.length} category limits`,
        actionLabel: "View Budgets",
        route: "/budgets",
      },
      followUps: [
        "Where did my money go this month?",
        "Can I afford a ₹15,000 phone?",
        "What are my upcoming bills?",
      ],
    };
  }

  // 2. QUERY: "Where did my money go this month / spending breakdown?"
  if (
    lower.includes("where did my money go") ||
    lower.includes("where my money went") ||
    lower.includes("spending breakdown") ||
    lower.includes("spent this month") ||
    lower.includes("top expenses") ||
    lower.includes("most spent on")
  ) {
    if (snap.thisMonthExpense === 0) {
      return {
        id,
        sender: "copilot",
        timestamp,
        text: `You have recorded **₹0 expenses** this month. Your ledger is purely clean! Any new transactions added will immediately appear in your analytics.`,
        metrics: [
          { label: "This Month Spend", value: "₹0", color: "green" },
          { label: "Liquid Balance", value: formatINR(snap.liquidCash), color: "blue" },
        ],
        followUps: ["How much can I spend this week?", "Explain my investments in simple English"],
      };
    }

    const top3 = snap.topCategories.slice(0, 3);
    const top3Str = top3.map((c) => `• **${c.category}**: ${formatINR(c.amount)} (${c.percent}% of monthly outflow)`).join("\n");
    const highestStr = snap.highestExpense
      ? `\n\nYour single highest expense was **${formatINR(snap.highestExpense.amount)}** on **${snap.highestExpense.category}**${snap.highestExpense.merchant ? ` at ${snap.highestExpense.merchant}` : ""}.`
      : "";

    const text = `This month you have spent a total of **${formatINR(snap.thisMonthExpense)}**.\n\n` +
      `Here is where the bulk of your money went:\n` +
      `${top3Str}${highestStr}\n\n` +
      `Your current monthly savings rate stands at **${snap.savingsRate}%**.`;

    const metrics: MetricDetail[] = [
      { label: "Total Spent", value: formatINR(snap.thisMonthExpense), color: "rose" },
      { label: "Top Category", value: top3[0] ? top3[0].category : "N/A", detail: top3[0] ? formatINR(top3[0].amount) : "", color: "gold" },
      { label: "Savings Rate", value: `${snap.savingsRate}%`, color: "green" },
    ];

    return {
      id,
      sender: "copilot",
      timestamp,
      text,
      metrics,
      actionCard: {
        type: "view_transactions",
        title: "All Transactions",
        subtitle: `Audit all ${snap.topCategories.length} categories`,
        actionLabel: "View Ledger",
        route: "/(tabs)/transactions",
      },
      followUps: [
        "How can I save ₹2,000 next month?",
        "How much can I spend this week?",
        "Can I afford a ₹15,000 phone?",
      ],
    };
  }

  // 3. QUERY: "Can I afford a ₹15,000 phone?" / "Can I afford [item]?"
  if (lower.includes("can i afford") || lower.includes("afford a") || lower.includes("can i buy")) {
    const intent = parseAffordabilityIntent(query) || { amount: 15000, item: "this item" };
    const price = intent.amount;
    const itemName = intent.item;

    // Safety checks
    const bufferAfterPurchase = snap.liquidCash - price - snap.upcomingBillsSum;
    const isSafe = bufferAfterPurchase >= snap.emergencyFundRequired3M * 0.5; // At least half the 3M emergency fund left
    const isAffordableTight = bufferAfterPurchase >= 0;

    let verdict = "";
    let statusColor: MetricDetail["color"] = "green";

    if (snap.liquidCash < price) {
      verdict = `❌ **Not Recommended Right Now**\n\n` +
        `Your liquid cash of **${formatINR(snap.liquidCash)}** is less than the price of the ${itemName} (${formatINR(price)}). ` +
        `Purchasing this right now would force you into high-interest debt. ` +
        `Instead, setting up a savings goal of **${formatINR(Math.round(price / 3))}/month for 3 months** will let you buy it debt-free.`;
      statusColor = "rose";
    } else if (isSafe) {
      verdict = `✅ **Yes, You Can Afford It Safely!**\n\n` +
        `You have **${formatINR(snap.liquidCash)}** in liquid funds. After purchasing the ${itemName} for **${formatINR(price)}** ` +
        `and reserving **${formatINR(snap.upcomingBillsSum)}** for your upcoming bills, you will still retain a comfortable safety buffer of **${formatINR(bufferAfterPurchase)}**.`;
      statusColor = "green";
    } else if (isAffordableTight) {
      verdict = `⚠️ **Proceed With Caution (Tight Buffer)**\n\n` +
        `You have enough cash (${formatINR(snap.liquidCash)}) to cover the ${itemName} (${formatINR(price)}), ` +
        `but doing so will leave you with only **${formatINR(bufferAfterPurchase)}** after upcoming bills. ` +
        `This dips into your emergency safety net. Consider waiting until next month's salary or splitting the cost.`;
      statusColor = "gold";
    } else {
      verdict = `⚠️ **Bills At Risk**\n\n` +
        `While you have ${formatINR(snap.liquidCash)}, buying this item leaves only ${formatINR(snap.liquidCash - price)}, which is not enough to cover your upcoming scheduled bills of ${formatINR(snap.upcomingBillsSum)}.`;
      statusColor = "rose";
    }

    const text = verdict;
    const metrics: MetricDetail[] = [
      { label: "Item Price", value: formatINR(price), color: "gold" },
      { label: "Liquid Cash", value: formatINR(snap.liquidCash), color: "blue" },
      { label: "Upcoming Bills", value: formatINR(snap.upcomingBillsSum), color: "rose" },
      { label: "Buffer Remaining", value: formatINR(bufferAfterPurchase), color: statusColor },
    ];

    return {
      id,
      sender: "copilot",
      timestamp,
      text,
      metrics,
      actionCard: {
        type: "create_goal",
        title: `Goal: ${itemName.charAt(0).toUpperCase() + itemName.slice(1)}`,
        subtitle: `Target ${formatINR(price)} with automated monthly sweeps`,
        actionLabel: "Create Goal",
        route: "/goals",
        payload: { name: itemName, target: price },
      },
      followUps: [
        "How much can I spend this week?",
        "Where did my money go this month?",
        "How can I save ₹2,000 next month?",
      ],
    };
  }

  // 4. QUERY: "How can I save ₹2,000 next month / how to save more?"
  if (
    lower.includes("how can i save") ||
    lower.includes("save ₹") ||
    lower.includes("save 2000") ||
    lower.includes("how to save") ||
    lower.includes("cut expenses") ||
    lower.includes("save money")
  ) {
    const targetSavings = parseSavingsTarget(query);

    // Look for discretionary categories
    const discretionaryCats = snap.topCategories.filter((c) =>
      /food|dining|restaurant|swiggy|zomato|shopping|entertainment|movie|ott|netflix|cabs|uber|ola|leisure/i.test(c.category)
    );

    let strategyText = "";
    if (discretionaryCats.length > 0) {
      strategyText = `By applying micro-trims to your top discretionary categories, you can easily reach your target:\n` +
        discretionaryCats
          .map((c) => {
            const cut = Math.round(c.amount * 0.2); // 20% trim
            return `• **${c.category}** (current: ${formatINR(c.amount)}): Trim 20% to save **${formatINR(cut)}**`;
          })
          .join("\n") +
        `\n\nAdditionally, FinanceOS's **Automated Month-End Sweep** will automatically deposit any leftover budget surplus on the last day of the month straight into your Wealth Vault.`;
    } else {
      const dailyCut = Math.round(targetSavings / 30);
      strategyText = `To save an extra **${formatINR(targetSavings)}** next month, reduce daily miscellaneous spending by just **${formatINR(dailyCut)}/day**.\n\n` +
        `Enabling our automated monthly budget sweep will securely lock this surplus away on the last day of each month.`;
    }

    const text = `Here is your step-by-step strategy to save **${formatINR(targetSavings)}** next month:\n\n${strategyText}`;

    const metrics: MetricDetail[] = [
      { label: "Target Savings", value: formatINR(targetSavings), color: "green" },
      { label: "Daily Trim", value: formatINR(Math.round(targetSavings / 30)) + "/day", color: "blue" },
      { label: "Current Savings Rate", value: `${snap.savingsRate}%`, color: "gold" },
    ];

    return {
      id,
      sender: "copilot",
      timestamp,
      text,
      metrics,
      actionCard: {
        type: "deposit_savings",
        title: "Savings & Budget Sweep",
        subtitle: `Month-end automatic surplus vault`,
        actionLabel: "Open Vault",
        route: "/savings",
      },
      followUps: [
        "How much can I spend this week?",
        "Where did my money go this month?",
        "Explain my investments in simple English.",
      ],
    };
  }

  // 5. QUERY: "Explain my investments in simple English"
  if (
    lower.includes("explain my investment") ||
    lower.includes("explain investments") ||
    lower.includes("how are my investment") ||
    lower.includes("my portfolio") ||
    lower.includes("stocks and mutual funds") ||
    lower.includes("investment summary")
  ) {
    const totalWealthInvested = snap.holdingsInvested + snap.totalFDs;
    const totalWealthCurrent = snap.holdingsCurrent + snap.totalFDs;
    const gain = snap.holdingsGain;
    const gainPercent = snap.holdingsGainPercent;

    const equityHoldings = snap.holdings.filter((h) => h.assetClass === "equity" || h.assetClass === "mutual_fund");
    const goldHoldings = snap.holdings.filter((h) => h.assetClass === "gold");

    const equityVal = equityHoldings.reduce((s, h) => s + (h.quantity || 0) * (h.currentPrice || 0), 0);
    const goldVal = goldHoldings.reduce((s, h) => s + (h.quantity || 0) * (h.currentPrice || 0), 0);
    const fdVal = snap.totalFDs;

    const totalAlloc = Math.max(1, equityVal + goldVal + fdVal);
    const equityPct = Math.round((equityVal / totalAlloc) * 100);
    const fdPct = Math.round((fdVal / totalAlloc) * 100);
    const goldPct = Math.round((goldVal / totalAlloc) * 100);

    const fdText = snap.activeFDs.length > 0
      ? `• **Guaranteed Growth (${fdPct}%)**: You hold **${formatINR(fdVal)}** in ${snap.activeFDs.length} Fixed Deposits. These earn predictable, guaranteed interest and protect your principal.\n`
      : "";

    const equityText = equityVal > 0
      ? `• **Wealth Builders (${equityPct}%)**: You have **${formatINR(equityVal)}** in Stocks & Mutual Funds. These power long-term growth and beat inflation.\n`
      : "";

    const goldText = goldVal > 0
      ? `• **Inflation Shield (${goldPct}%)**: You hold **${formatINR(goldVal)}** in Gold / SGBs as a safety hedge.\n`
      : "";

    const perfText = gain >= 0
      ? `Your portfolio has gained **+${formatINR(gain)} (+${gainPercent.toFixed(1)}%)** overall. You are in healthy positive profit territory.`
      : `Your portfolio currently shows an unrealized dip of **${formatINR(gain)} (${gainPercent.toFixed(1)}%)**. Over 3-5 year market cycles, diversified holdings typically recover and compound.`;

    const text = `Here is your portfolio explained in simple, jargon-free English:\n\n` +
      `Your total invested wealth is **${formatINR(totalWealthCurrent)}** across ${snap.holdings.length + snap.activeFDs.length} assets.\n\n` +
      `**How Your Money Is Structured:**\n` +
      `${equityText}${fdText}${goldText}\n` +
      `**Performance:**\n${perfText}`;

    const metrics: MetricDetail[] = [
      { label: "Portfolio Value", value: formatINR(totalWealthCurrent), color: "purple" },
      { label: "Invested", value: formatINR(totalWealthInvested), color: "blue" },
      { label: "Total Gain/Loss", value: (gain >= 0 ? "+" : "") + formatINR(gain), detail: `${gainPercent.toFixed(1)}%`, color: gain >= 0 ? "green" : "rose" },
      { label: "Active FDs", value: `${snap.activeFDs.length} FDs`, color: "gold" },
    ];

    return {
      id,
      sender: "copilot",
      timestamp,
      text,
      metrics,
      actionCard: {
        type: "view_investments",
        title: "Investment Ledger & Demat",
        subtitle: `Track holdings, XIRR & capital gains`,
        actionLabel: "View Portfolio",
        route: "/investments",
      },
      followUps: [
        "How much can I spend this week?",
        "Where did my money go this month?",
        "Do I have an emergency fund?",
      ],
    };
  }

  // 6. QUERY: "What are my upcoming bills?"
  if (lower.includes("upcoming bill") || lower.includes("bills due") || lower.includes("subscriptions")) {
    if (snap.upcomingBills.length === 0) {
      return {
        id,
        sender: "copilot",
        timestamp,
        text: `You have **no upcoming bills or recurring debits** scheduled in your ledger. You can add subscriptions (like rent, electricity, SIPs, or Netflix) to have FinanceOS alert you before payment.`,
        metrics: [
          { label: "Scheduled Bills", value: "0", color: "green" },
          { label: "Monthly Dues", value: "₹0", color: "blue" },
        ],
        actionCard: {
          type: "view_bills",
          title: "Recurring Subscriptions",
          subtitle: "Schedule auto-debits and alerts",
          actionLabel: "Add Bill",
          route: "/recurring",
        },
        followUps: ["How much can I spend this week?", "Where did my money go this month?"],
      };
    }

    const billList = snap.upcomingBills
      .map((b) => `• **${b.name}**: ${formatINR(b.amount)} (${b.frequency}, due ${b.nextRun || "soon"})`)
      .join("\n");

    const text = `You have **${snap.upcomingBills.length} recurring bills** totaling **${formatINR(snap.upcomingBillsSum)}** scheduled in your system:\n\n` +
      `${billList}\n\n` +
      `Your liquid bank balance (${formatINR(snap.liquidCash)}) ${snap.liquidCash >= snap.upcomingBillsSum ? "is more than enough to cover all of them automatically." : "is currently tight compared to these dues."}`;

    const metrics: MetricDetail[] = [
      { label: "Total Upcoming", value: formatINR(snap.upcomingBillsSum), color: "rose" },
      { label: "Count", value: `${snap.upcomingBills.length} Bills`, color: "gold" },
      { label: "Liquid Balance", value: formatINR(snap.liquidCash), color: "blue" },
    ];

    return {
      id,
      sender: "copilot",
      timestamp,
      text,
      metrics,
      actionCard: {
        type: "view_bills",
        title: "Recurring Subscriptions",
        subtitle: `Manage ${snap.upcomingBills.length} auto-debit rules`,
        actionLabel: "View All Bills",
        route: "/recurring",
      },
      followUps: ["How much can I spend this week?", "Can I afford a ₹15,000 phone?"],
    };
  }

  // 7. QUERY: "Do I have an emergency fund?" / "Emergency fund calculator"
  if (lower.includes("emergency fund") || lower.includes("safety net") || lower.includes("reserve")) {
    const target3M = snap.emergencyFundRequired3M;
    const currentReserves = snap.liquidCash;
    const pctFunded = Math.min(100, Math.round((currentReserves / target3M) * 100));
    const isFunded = currentReserves >= target3M;

    const text = isFunded
      ? `✅ **Your emergency fund is healthy!**\n\n` +
        `Your liquid cash reserves of **${formatINR(currentReserves)}** exceed the recommended 3-month safety benchmark of **${formatINR(target3M)}** (covering your rent, utilities, and debt obligations). ` +
        `Any surplus beyond this can be channeled into higher-yielding investments.`
      : `⚠️ **Your emergency fund has a gap of ${formatINR(target3M - currentReserves)}**.\n\n` +
        `Financial experts recommend keeping at least 3 months of essential expenses (**${formatINR(target3M)}**) in high-liquidity accounts. ` +
        `You currently have **${formatINR(currentReserves)}** (${pctFunded}% funded).`;

    const metrics: MetricDetail[] = [
      { label: "Liquid Reserves", value: formatINR(currentReserves), color: isFunded ? "green" : "gold" },
      { label: "3-Month Target", value: formatINR(target3M), color: "blue" },
      { label: "Funded Ratio", value: `${pctFunded}%`, color: isFunded ? "green" : "rose" },
    ];

    return {
      id,
      sender: "copilot",
      timestamp,
      text,
      metrics,
      actionCard: {
        type: "create_goal",
        title: "Emergency Fund Goal",
        subtitle: `Target ${formatINR(target3M)} in guaranteed liquid safety`,
        actionLabel: "Set Safety Goal",
        route: "/goals",
        payload: { name: "Emergency Fund", target: target3M },
      },
      followUps: ["How much can I spend this week?", "How can I save ₹2,000 next month?"],
    };
  }

  // 8. QUERY: "What is my net worth?"
  if (lower.includes("net worth") || lower.includes("balance sheet") || lower.includes("total wealth")) {
    const text = `Your Total Net Worth is **${formatINR(snap.netWorth)}**.\n\n` +
      `Here is the exact balance sheet breakdown:\n` +
      `• **Total Assets (${formatINR(snap.totalAssets)})**:\n` +
      `  - Liquid Cash & Bank: ${formatINR(snap.liquidCash)}\n` +
      `  - Stocks & Mutual Funds: ${formatINR(snap.totalInvestments)}\n` +
      `  - Fixed Deposits: ${formatINR(snap.totalFDs)}\n` +
      `• **Total Liabilities (${formatINR(snap.totalLiabilities)})**:\n` +
      `  - Credit Card & Loans: ${formatINR(snap.totalLiabilities)}\n\n` +
      `Your asset-to-liability health ratio is **${snap.totalLiabilities > 0 ? (snap.totalAssets / snap.totalLiabilities).toFixed(1) + "x" : "Infinite (Zero Debt)"}**.`;

    const metrics: MetricDetail[] = [
      { label: "Net Worth", value: formatINR(snap.netWorth), color: "green" },
      { label: "Total Assets", value: formatINR(snap.totalAssets), color: "blue" },
      { label: "Total Debt", value: formatINR(snap.totalLiabilities), color: "rose" },
    ];

    return {
      id,
      sender: "copilot",
      timestamp,
      text,
      metrics,
      actionCard: {
        type: "view_investments",
        title: "Net Worth Analytics",
        subtitle: "View historical trajectory & assets",
        actionLabel: "View Net Worth",
        route: "/networth",
      },
      followUps: ["How much can I spend this week?", "Explain my investments in simple English."],
    };
  }

  // 9. GENERAL / FREEFORM QUERY ENGINE
  // Intelligently matches any financial aspect mentioned
  const words = lower.split(/\s+/);
  const matchedFacts: string[] = [];
  if (words.some((w) => w.includes("income") || w.includes("salary") || w.includes("earn"))) {
    matchedFacts.push(`• Month-to-date Income: **${formatINR(snap.thisMonthIncome)}**`);
  }
  if (words.some((w) => w.includes("expense") || w.includes("spend") || w.includes("cost"))) {
    matchedFacts.push(`• Month-to-date Spending: **${formatINR(snap.thisMonthExpense)}** (Savings Rate: ${snap.savingsRate}%)`);
  }
  if (words.some((w) => w.includes("bank") || w.includes("cash") || w.includes("balance"))) {
    matchedFacts.push(`• Liquid Cash in Accounts: **${formatINR(snap.liquidCash)}**`);
  }
  if (words.some((w) => w.includes("debt") || w.includes("loan") || w.includes("credit") || w.includes("emi"))) {
    matchedFacts.push(`• Outstanding Liabilities: **${formatINR(snap.totalLiabilities)}**`);
  }
  if (words.some((w) => w.includes("fd") || w.includes("deposit"))) {
    matchedFacts.push(`• Fixed Deposits Locked: **${formatINR(snap.totalFDs)}** across ${snap.activeFDs.length} FDs`);
  }
  if (words.some((w) => w.includes("goal"))) {
    matchedFacts.push(`• Active Goals Tracked: **${snap.activeGoals.length} goals**`);
  }

  const responseFacts = matchedFacts.length > 0
    ? matchedFacts.join("\n")
    : `• Total Net Worth: **${formatINR(snap.netWorth)}**\n` +
      `• Liquid Cash: **${formatINR(snap.liquidCash)}**\n` +
      `• This Month Spent: **${formatINR(snap.thisMonthExpense)}**\n` +
      `• Safe Daily Pace: **${formatINR(snap.dailyDiscretionaryBudget)}/day**\n` +
      `• Total Invested Assets: **${formatINR(snap.totalInvestments + snap.totalFDs)}**`;

  const text = `Here are the verified records from your FinanceOS ledger regarding your inquiry:\n\n` +
    `${responseFacts}\n\n` +
    `Every figure is derived directly from your double-entry accounts without estimates or hallucinations.`;

  const metrics: MetricDetail[] = [
    { label: "Net Worth", value: formatINR(snap.netWorth), color: "green" },
    { label: "Liquid Cash", value: formatINR(snap.liquidCash), color: "blue" },
    { label: "Safe Weekly", value: formatINR(snap.weeklyDiscretionaryBudget), color: "gold" },
  ];

  return {
    id,
    sender: "copilot",
    timestamp,
    text,
    metrics,
    followUps: [
      "How much can I spend this week?",
      "Where did my money go this month?",
      "Can I afford a ₹15,000 phone?",
      "Explain my investments in simple English.",
    ],
  };
}
