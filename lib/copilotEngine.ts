import { budgetStatus, normalizeBudgetCategoryKey, spendingForBudgetCategory } from "./budget";
import {
  consolidatedNetWorth,
  isExpenseCashflowTransaction,
  isIncomeCashflowTransaction,
  parseLedgerDate,
  round2,
  totalAssets as computeTotalAssets,
  totalLiabilities as computeTotalLiabilities,
} from "./finance";
import { useFinanceStore } from "./store";
import { Transaction, Account, FixedDeposit, Goal, Liability } from "./types";
import { Holding, Budget, RecurringRule } from "./store";

export interface MetricDetail {
  label: string;
  value: string;
  detail?: string;
  color?: "green" | "blue" | "gold" | "rose" | "purple";
}

export interface AdvisorActionCard {
  type: "create_goal" | "adjust_budget" | "view_investments" | "deposit_savings" | "view_bills" | "view_transactions";
  title: string;
  subtitle: string;
  actionLabel: string;
  route: string;
  payload?: Record<string, unknown>;
}

export type CopilotActionCard = AdvisorActionCard;

export interface AdvisorMessage {
  id: string;
  sender: "user" | "advisor";
  timestamp: string;
  text: string;
  metrics?: MetricDetail[];
  actionCard?: AdvisorActionCard;
  followUps?: string[];
}

export type CopilotMessage = AdvisorMessage;

export interface FinancialSnapshot {
  accountsCount: number;
  liquidCash: number;
  creditCardDebt: number;
  loanDebt: number;
  totalLiabilities: number;
  totalInvestments: number;
  totalFDs: number;
  totalAssets: number;
  netWorth: number;
  thisMonthIncome: number;
  thisMonthExpense: number;
  lastMonthIncome: number;
  lastMonthExpense: number;
  thisWeekIncome: number;
  thisWeekExpense: number;
  incomeRecordCount: number;
  expenseRecordCount: number;
  transferLikeExpenseCount: number;
  savingsRate: number | null;
  topCategories: { category: string; amount: number; percent: number }[];
  highestExpense: Transaction | null;
  upcomingBills: RecurringRule[];
  upcomingBillOccurrences: { name: string; amount: number; date: string; frequency: string }[];
  upcomingBillsSum: number;
  daysInMonth: number;
  dayOfMonth: number;
  remainingDaysInMonth: number;
  hasBudgetPlan: boolean;
  budgetCategoryCount: number;
  budgetLeft: number;
  dailyBudgetPace: number;
  weeklyBudgetPace: number;
  essentialMonthlySpend: number;
  emergencyFundRequired3M: number;
  activeGoals: Goal[];
  activeFDs: FixedDeposit[];
  holdings: Holding[];
  holdingsInvested: number;
  holdingsCurrent: number;
  holdingsGain: number;
  holdingsGainPercent: number | null;
}

function finiteAmount(value: unknown): number {
  const amount = Number(value);
  return Number.isFinite(amount) ? amount : 0;
}

function toDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function advanceRecurringDate(date: Date, frequency: RecurringRule["frequency"]): Date {
  const day = date.getDate();
  if (frequency === "weekly") {
    const next = new Date(date);
    next.setDate(next.getDate() + 7);
    return next;
  }
  if (frequency === "monthly") {
    const firstOfNextMonth = new Date(date.getFullYear(), date.getMonth() + 1, 1);
    const lastDay = new Date(firstOfNextMonth.getFullYear(), firstOfNextMonth.getMonth() + 1, 0).getDate();
    return new Date(firstOfNextMonth.getFullYear(), firstOfNextMonth.getMonth(), Math.min(day, lastDay));
  }
  const targetYear = date.getFullYear() + 1;
  const lastDay = new Date(targetYear, date.getMonth() + 1, 0).getDate();
  return new Date(targetYear, date.getMonth(), Math.min(day, lastDay));
}

function getOccurrencesInNext30Days(rule: RecurringRule, today: Date, through: Date) {
  const firstDate = parseLedgerDate(rule.nextRun);
  if (!firstDate) return [] as { name: string; amount: number; date: string; frequency: string }[];
  firstDate.setHours(0, 0, 0, 0);
  let occurrence = firstDate;
  let guard = 0;
  while (occurrence < today && guard < 100) {
    occurrence = advanceRecurringDate(occurrence, rule.frequency);
    guard += 1;
  }
  const results: { name: string; amount: number; date: string; frequency: string }[] = [];
  while (occurrence <= through && guard < 100) {
    results.push({
      name: rule.name || "Scheduled payment",
      amount: Math.max(0, finiteAmount(rule.amount)),
      date: toDateKey(occurrence),
      frequency: rule.frequency,
    });
    occurrence = advanceRecurringDate(occurrence, rule.frequency);
    guard += 1;
  }
  return results;
}

/** Calculates a local, read-only summary from the records currently in the store. */
export function buildFinancialSnapshot(
  state: ReturnType<typeof useFinanceStore.getState>,
  now = new Date()
): FinancialSnapshot {
  const accounts: Account[] = state.accounts || [];
  const transactions: Transaction[] = state.transactions || [];
  const liabilities: Liability[] = state.liabilities || [];
  const fixedDeposits: FixedDeposit[] = state.fixedDeposits || [];
  const holdings: Holding[] = state.holdings || [];
  const goals: Goal[] = state.goals || [];
  const recurringRules: RecurringRule[] = state.recurring || [];
  const budgets: Budget[] = state.budgets || [];

  const liquidCash = round2(
    accounts
      .filter((account) => account.type !== "credit_card")
      .reduce((sum, account) => sum + Math.max(0, finiteAmount(account.balance)), 0)
  );
  const creditCardDebt = round2(
    accounts
      .filter((account) => account.type === "credit_card")
      .reduce((sum, account) => sum + Math.max(0, -finiteAmount(account.balance)), 0)
  );
  const overdraftDebt = round2(
    accounts
      .filter((account) => account.type !== "credit_card")
      .reduce((sum, account) => sum + Math.max(0, -finiteAmount(account.balance)), 0)
  );
  const loanDebt = round2(
    liabilities.reduce((sum, liability) => sum + Math.max(0, finiteAmount(liability.outstandingAmount)), 0)
  );
  const totalLiabilities = round2(computeTotalLiabilities(accounts, liabilities));

  const holdingsInvested = round2(
    holdings.reduce((sum, holding) => sum + Math.max(0, finiteAmount(holding.quantity) * finiteAmount(holding.averageCost)), 0)
  );
  const holdingsCurrent = round2(
    holdings.reduce((sum, holding) => sum + Math.max(0, finiteAmount(holding.quantity) * finiteAmount(holding.currentPrice)), 0)
  );
  const holdingsGain = round2(holdingsCurrent - holdingsInvested);
  const holdingsGainPercent = holdingsInvested > 0 ? (holdingsGain / holdingsInvested) * 100 : null;
  const totalInvestments = holdingsCurrent;
  const totalFDs = round2(
    fixedDeposits.reduce((sum, deposit) => sum + Math.max(0, finiteAmount(deposit.depositAmount)), 0)
  );
  const totalAssets = round2(
    computeTotalAssets(accounts, state.assets || [], holdings, fixedDeposits)
  );
  const netWorth = round2(
    consolidatedNetWorth({
      accounts,
      assets: state.assets || [],
      liabilities,
      holdings,
      fixedDeposits,
    })
  );
  void overdraftDebt;

  const year = now.getFullYear();
  const month = now.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const dayOfMonth = now.getDate();
  const remainingDaysInMonth = Math.max(1, daysInMonth - dayOfMonth + 1);
  const thisMonthTxns = transactions.filter((transaction) => {
    const date = parseLedgerDate(transaction.date);
    return date !== null && date.getFullYear() === year && date.getMonth() === month;
  });
  const incomeRows = thisMonthTxns.filter((transaction) => isIncomeCashflowTransaction(transaction));
  const expenseRows = thisMonthTxns.filter((transaction) => isExpenseCashflowTransaction(transaction));
  const transferLikeExpenseRows = expenseRows.filter((transaction) => {
    const description = `${transaction.merchant || ""} ${transaction.note || ""}`;
    return /\b(?:transfer|sweep|move|moved)\b/i.test(description)
      && /\b(?:savings?|own account|between accounts)\b/i.test(description);
  });
  const thisMonthIncome = round2(incomeRows.reduce((sum, transaction) => sum + Math.max(0, finiteAmount(transaction.amount)), 0));
  const thisMonthExpense = round2(expenseRows.reduce((sum, transaction) => sum + Math.max(0, finiteAmount(transaction.amount)), 0));

  const prevMonthDate = new Date(year, month - 1, 1);
  const prevYear = prevMonthDate.getFullYear();
  const prevMonth = prevMonthDate.getMonth();
  const lastMonthTxns = transactions.filter((transaction) => {
    const date = parseLedgerDate(transaction.date);
    return date !== null && date.getFullYear() === prevYear && date.getMonth() === prevMonth;
  });
  const lastMonthIncome = round2(
    lastMonthTxns
      .filter((t) => isIncomeCashflowTransaction(t))
      .reduce((sum, t) => sum + Math.max(0, finiteAmount(t.amount)), 0)
  );
  const lastMonthExpense = round2(
    lastMonthTxns
      .filter((t) => isExpenseCashflowTransaction(t))
      .reduce((sum, t) => sum + Math.max(0, finiteAmount(t.amount)), 0)
  );

  const weekStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6, 0, 0, 0, 0);
  const thisWeekTxns = transactions.filter((transaction) => {
    const date = parseLedgerDate(transaction.date);
    return date !== null && date.getTime() >= weekStart.getTime() && date.getTime() <= now.getTime();
  });
  const thisWeekIncome = round2(
    thisWeekTxns
      .filter((t) => isIncomeCashflowTransaction(t))
      .reduce((sum, t) => sum + Math.max(0, finiteAmount(t.amount)), 0)
  );
  const thisWeekExpense = round2(
    thisWeekTxns
      .filter((t) => isExpenseCashflowTransaction(t))
      .reduce((sum, t) => sum + Math.max(0, finiteAmount(t.amount)), 0)
  );
  const savingsRate = thisMonthIncome > 0
    ? Math.round(((thisMonthIncome - thisMonthExpense) / thisMonthIncome) * 1000) / 10
    : null;

  const categoryTotals = new Map<string, { name: string; amount: number }>();
  for (const transaction of expenseRows) {
    const name = (transaction.category || "Other").trim() || "Other";
    const key = normalizeBudgetCategoryKey(name);
    const current = categoryTotals.get(key);
    categoryTotals.set(key, {
      name: current?.name ?? name,
      amount: round2((current?.amount ?? 0) + Math.max(0, finiteAmount(transaction.amount))),
    });
  }
  const topCategories = [...categoryTotals.values()]
    .map(({ name, amount }) => ({ category: name, amount, percent: thisMonthExpense > 0 ? Math.round((amount / thisMonthExpense) * 100) : 0 }))
    .sort((a, b) => b.amount - a.amount);
  const highestExpense = expenseRows.reduce<Transaction | null>(
    (highest, transaction) => !highest || finiteAmount(transaction.amount) > finiteAmount(highest.amount) ? transaction : highest,
    null
  );

  const today = new Date(year, month, dayOfMonth);
  const through = new Date(today);
  through.setDate(through.getDate() + 30);
  const recurringExpenses = recurringRules.filter((rule) => rule.active && rule.type === "expense");
  const billsWithOccurrences = recurringExpenses.map((rule) => ({
    rule,
    occurrences: getOccurrencesInNext30Days(rule, today, through),
  }));
  const upcomingBillOccurrences = billsWithOccurrences
    .flatMap((entry) => entry.occurrences)
    .sort((a, b) => a.date.localeCompare(b.date));
  const upcomingBills = billsWithOccurrences
    .filter((entry) => entry.occurrences.length > 0)
    .map((entry) => entry.rule);
  const upcomingBillsSum = upcomingBillOccurrences.reduce((sum, item) => sum + item.amount, 0);

  const categoryRawSpending = new Map<string, number>();
  for (const transaction of expenseRows) {
    const name = (transaction.category || "Other").trim() || "Other";
    categoryRawSpending.set(name, (categoryRawSpending.get(name) ?? 0) + Math.max(0, finiteAmount(transaction.amount)));
  }
  const spendingRecord = Object.fromEntries(categoryRawSpending.entries());
  const budgetLimits = new Map<string, { name: string; limit: number }>();
  for (const budget of budgets) {
    const name = (budget.category || "").trim();
    if (!name) continue;
    const key = normalizeBudgetCategoryKey(name);
    const st = budgetStatus(budget, transactions, now, state.savingsSweeps || []);
    const eff = st.effectiveLimit ?? Math.max(0, finiteAmount(budget.monthlyLimit));
    const current = budgetLimits.get(key);
    budgetLimits.set(key, { name: current?.name ?? name, limit: round2((current?.limit ?? 0) + eff) });
  }
  const budgetLeft = round2(
    [...budgetLimits.values()].reduce((sum, budget) => {
      const spent = spendingForBudgetCategory(spendingRecord, budget.name);
      return sum + Math.max(0, budget.limit - spent);
    }, 0)
  );
  const hasBudgetPlan = budgetLimits.size > 0;
  const dailyBudgetPace = hasBudgetPlan ? Math.round(budgetLeft / remainingDaysInMonth) : 0;
  const weeklyBudgetPace = hasBudgetPlan ? Math.min(budgetLeft, dailyBudgetPace * 7) : 0;

  const essentialCategoryPattern = /\b(rent|housing|mortgage|utilities|utility|electricity|water|gas|groceries|grocery|food|medical|health|insurance|education|loan|emi|transport)\b/i;
  const essentialMonthlySpend = topCategories
    .filter((category) => essentialCategoryPattern.test(category.category))
    .reduce((sum, category) => sum + category.amount, 0);

  return {
    accountsCount: accounts.length,
    liquidCash,
    creditCardDebt,
    loanDebt,
    totalLiabilities,
    totalInvestments,
    totalFDs,
    totalAssets,
    netWorth,
    thisMonthIncome,
    thisMonthExpense,
    lastMonthIncome,
    lastMonthExpense,
    thisWeekIncome,
    thisWeekExpense,
    incomeRecordCount: incomeRows.length,
    expenseRecordCount: expenseRows.length,
    transferLikeExpenseCount: transferLikeExpenseRows.length,
    savingsRate,
    topCategories,
    highestExpense,
    upcomingBills,
    upcomingBillOccurrences,
    upcomingBillsSum,
    daysInMonth,
    dayOfMonth,
    remainingDaysInMonth,
    hasBudgetPlan,
    budgetCategoryCount: budgetLimits.size,
    budgetLeft,
    dailyBudgetPace,
    weeklyBudgetPace,
    essentialMonthlySpend,
    emergencyFundRequired3M: essentialMonthlySpend * 3,
    activeGoals: goals,
    activeFDs: fixedDeposits,
    holdings,
    holdingsInvested,
    holdingsCurrent,
    holdingsGain,
    holdingsGainPercent,
  };
}

/** Formats a number in Indian grouping style, for example ₹1,45,000. */
export function formatINR(value: number): string {
  if (!Number.isFinite(value)) return "—";
  const rounded = Math.round(value);
  const sign = rounded < 0 ? "-" : "";
  const digits = Math.abs(rounded).toString();
  const lastThree = digits.slice(-3);
  const leading = digits.slice(0, -3);
  const grouped = leading ? `${leading.replace(/\B(?=(\d{2})+(?!\d))/g, ",")},${lastThree}` : lastThree;
  return `${sign}₹${grouped}`;
}

function parseMoneyAmount(text: string): { amount: number; end: number } | null {
  const patterns = [
    /(?:₹|rs\.?|inr)\s*(\d[\d,]*(?:\.\d+)?)\s*(k|lakh|lac|lacs|l)?/i,
    /(\d[\d,]*(?:\.\d+)?)\s*(k|lakh|lac|lacs|l)\b/i,
    /(\d[\d,]*(?:\.\d+)?)/i,
  ];
  for (const pattern of patterns) {
    const match = pattern.exec(text);
    if (!match) continue;
    const base = Number(match[1].replace(/,/g, ""));
    const unit = (match[2] || "").toLowerCase();
    const multiplier = unit === "k" ? 1_000 : ["l", "lac", "lacs", "lakh"].includes(unit) ? 100_000 : 1;
    const amount = base * multiplier;
    if (Number.isFinite(amount) && amount > 0) return { amount, end: (match.index ?? 0) + match[0].length };
  }
  return null;
}

export function parseAffordabilityIntent(text: string): { amount: number; item: string } | null {
  const found = parseMoneyAmount(text);
  if (!found) return null;
  const tail = text.slice(found.end).replace(/^\s*(?:for|on|towards|of)?\s*/i, "");
  const item = tail
    .replace(/\b(?:rupees?|rs\.?|inr|only)\b/gi, " ")
    .replace(/[?!.,]+/g, " ")
    .trim();
  return { amount: found.amount, item: item || "this purchase" };
}

export function parseSavingsTarget(text: string): number | null {
  const savingsIntent = /\bsav(?:e|ing)\b/i.exec(text);
  if (!savingsIntent) return null;
  const found = parseMoneyAmount(text.slice(savingsIntent.index + savingsIntent[0].length));
  return found?.amount ?? null;
}

let messageSequence = 0;
function createMessage(text: string, extras: Partial<Omit<AdvisorMessage, "id" | "sender" | "timestamp" | "text">> = {}): AdvisorMessage {
  messageSequence = (messageSequence + 1) % 1_000_000;
  return {
    id: `advisor_${Date.now()}_${messageSequence}`,
    sender: "advisor",
    timestamp: new Date().toISOString(),
    text,
    ...extras,
  };
}

const FOLLOW_UPS = [
  "Where did my money go this month?",
  "Show my budget progress",
  "What payments are due soon?",
];

function categoryForQuery(query: string, categories: FinancialSnapshot["topCategories"]) {
  const lower = query.toLocaleLowerCase();
  return categories.find((item) => lower.includes(item.category.toLocaleLowerCase()))
    ?? categories.find((item) => item.category.toLocaleLowerCase().split(/[^\p{L}\p{N}]+/u).some((word) => word.length > 2 && lower.includes(word)));
}

function currencyMetrics(...items: MetricDetail[]): MetricDetail[] {
  return items;
}

function transferReviewNote(count: number): string {
  if (count < 1) return "";
  const description = count === 1
    ? "One saved expense has wording that may describe a transfer."
    : `${count} saved expenses have wording that may describe transfers.`;
  return `${description} If it was money moved between your own accounts, edit it in Activity as a transfer; this summary currently counts it as spending.`;
}

/** Answers supported financial questions using only the current FinanceOS records. */
export function processFinancialQuery(
  rawQuery: string,
  state: ReturnType<typeof useFinanceStore.getState>
): CopilotMessage {
  const query = rawQuery.trim();
  const lower = query.toLocaleLowerCase();
  const snap = buildFinancialSnapshot(state);
  const ledgerNote = "These figures use records saved in FinanceOS and may be incomplete if balances or transactions are missing or out of date.";

  if (!query) return createMessage("Ask about your recorded spending, budgets, accounts, goals, investments, or upcoming payments.");

  if (lower.includes("how much can i spend") || lower.includes("spend this week") || lower.includes("spend today") || lower.includes("daily spend") || lower.includes("safe to spend")) {
    if (!snap.hasBudgetPlan) {
      return createMessage(
        "I can't estimate a spending pace yet because no category budgets are saved. Add monthly limits in Budgets first; then I can calculate what remains from those limits.",
        {
          actionCard: { type: "adjust_budget", title: "Set a monthly budget", subtitle: "Add limits for the categories you want to track", actionLabel: "Open Budgets", route: "/budgets" },
          followUps: ["Where did my money go this month?", "What payments are due soon?"],
        }
      );
    }
    const isDaily = lower.includes("today") || lower.includes("daily");
    const isMonthly = lower.includes("this month") || lower.includes("month");
    const amount = isDaily ? snap.dailyBudgetPace : isMonthly ? snap.budgetLeft : snap.weeklyBudgetPace;
    const period = isDaily ? "per day" : isMonthly ? "across the rest of this month" : "over the next 7 days";
    const text = `Across the ${snap.budgetCategoryCount} budget categories you set, **${formatINR(snap.budgetLeft)}** remains for this month. An even pace is about **${formatINR(isDaily ? snap.dailyBudgetPace : snap.weeklyBudgetPace)} ${isDaily ? "a day" : "for the next 7 days"}**. This is a budget calculation, not a check of your bank balance.\n\n${ledgerNote}`;
    return createMessage(text, {
      metrics: currencyMetrics(
        { label: "Budget remaining", value: formatINR(snap.budgetLeft), color: "green" },
        { label: isDaily ? "Daily pace" : "7-day pace", value: formatINR(amount), detail: period, color: "blue" },
        { label: "Categories planned", value: String(snap.budgetCategoryCount), color: "gold" }
      ),
      actionCard: { type: "adjust_budget", title: "Review category budgets", subtitle: "Check the limits and spending used in this estimate", actionLabel: "View Budgets", route: "/budgets" },
      followUps: ["Where did my money go this month?", "How much did I spend on food?", "What payments are due soon?"],
    });
  }

  if (lower.includes("where did my money go") || lower.includes("where my money went") || lower.includes("spending breakdown") || lower.includes("spent this month") || lower.includes("top expenses") || lower.includes("most spent on")) {
    if (snap.expenseRecordCount === 0) {
      return createMessage("There are no expense transactions saved for this month. That means I don't have spending to summarize; it doesn't confirm that no expenses happened.", {
        metrics: [{ label: "Recorded expenses", value: "0", color: "blue" }],
        actionCard: { type: "view_transactions", title: "Add or review activity", subtitle: "Keep the ledger up to date", actionLabel: "Open Activity", route: "/(tabs)/transactions" },
        followUps: ["Show my account balances", "Show my budget progress"],
      });
    }
    const top3 = snap.topCategories.slice(0, 3);
    const breakdown = top3.map((category) => `• ${category.category}: ${formatINR(category.amount)} (${category.percent}% of recorded expenses)`).join("\n");
    const highest = snap.highestExpense
      ? `\n\nLargest recorded expense: ${formatINR(snap.highestExpense.amount)} for ${snap.highestExpense.category}${snap.highestExpense.merchant ? ` at ${snap.highestExpense.merchant}` : ""}.`
      : "";
    const rateLine = snap.savingsRate === null ? "No income is recorded this month, so a savings rate is unavailable." : `Recorded income minus expenses is ${snap.savingsRate}% of recorded income.`;
    const transferNote = transferReviewNote(snap.transferLikeExpenseCount);
    return createMessage(`You have recorded **${formatINR(snap.thisMonthExpense)}** in expenses this month.\n\n${breakdown}${highest}\n\n${rateLine}${transferNote ? `\n\n${transferNote}` : ""}\n\n${ledgerNote}`, {
      metrics: [
        { label: "Recorded expenses", value: formatINR(snap.thisMonthExpense), color: "rose" },
        { label: "Top category", value: top3[0]?.category ?? "—", detail: top3[0] ? formatINR(top3[0].amount) : undefined, color: "gold" },
        { label: "Savings rate", value: snap.savingsRate === null ? "Unavailable" : `${snap.savingsRate}%`, color: "green" },
      ],
      actionCard: { type: "view_transactions", title: "Transaction activity", subtitle: "Search or correct a saved record", actionLabel: "Open Activity", route: "/(tabs)/transactions" },
      followUps: ["How much did I spend on food?", "Show my budget progress", "What was my largest expense?"],
    });
  }

  if (lower.includes("can i afford") || lower.includes("can i buy") || lower.includes("should i buy") || lower.includes("afford a")) {
    const intent = parseAffordabilityIntent(query);
    if (!intent) return createMessage("What is the price of the item? Include an amount such as ₹15,000 or 15k, and I can compare it with the liquid balances you have recorded.");
    if (snap.accountsCount === 0) {
      return createMessage("I can't compare this purchase with your money yet because you haven't added any accounts. Add the accounts you want included, then keep their balances up to date.", {
        actionCard: { type: "view_transactions", title: "Add an account", subtitle: "Enter the balance you want included", actionLabel: "Open Accounts", route: "/accounts" },
      });
    }
    const remainingAfterPriceAndScheduled = snap.liquidCash - intent.amount - snap.upcomingBillsSum;
    const cashCoversPrice = snap.liquidCash >= intent.amount;
    const summary = cashCoversPrice
      ? `Your recorded bank, cash, and wallet balances cover the ${formatINR(intent.amount)} price. After the scheduled payments I can see for the next 30 days, the simple balance would be ${formatINR(remainingAfterPriceAndScheduled)}.`
      : `Your recorded bank, cash, and wallet balances total ${formatINR(snap.liquidCash)}, which is below the ${formatINR(intent.amount)} price.`;
    const text = `${summary}\n\nThis does not include unrecorded expenses, account changes, or other commitments, so it is not a personal recommendation. ${ledgerNote}`;
    return createMessage(text, {
      metrics: [
        { label: "Item price", value: formatINR(intent.amount), color: "gold" },
        { label: "Recorded liquid balances", value: formatINR(snap.liquidCash), color: "blue" },
        { label: "Scheduled in 30 days", value: formatINR(snap.upcomingBillsSum), color: "rose" },
        { label: "After price and scheduled", value: formatINR(remainingAfterPriceAndScheduled), color: remainingAfterPriceAndScheduled >= 0 ? "green" : "rose" },
      ],
      actionCard: { type: "create_goal", title: `Plan for ${intent.item}`, subtitle: `Track a ${formatINR(intent.amount)} target`, actionLabel: "Open Goals", route: "/goals" },
      followUps: ["What payments are due soon?", "Show my account balances", "How can I save money?"],
    });
  }

  if (lower.includes("how can i save") || lower.includes("how to save") || lower.includes("save money") || lower.includes("cut expenses") || lower.includes("can i reduce") || lower.includes("reduce expenses") || /\bsaving\b/.test(lower)) {
    const target = parseSavingsTarget(query);
    if (!target) {
      const flexibleCategories = snap.topCategories.filter((category) => /food|dining|restaurant|swiggy|zomato|shopping|entertainment|movie|ott|netflix|cab|uber|ola|leisure|subscriptions|personal/i.test(category.category));
      if ((lower.includes("can i reduce") || lower.includes("reduce") || lower.includes("cut")) && flexibleCategories.length > 0) {
        const lines = flexibleCategories.slice(0, 3).map((c) => `• ${c.category}: ${formatINR(c.amount)} (${c.percent}%)`).join("\n");
        const flexSum = flexibleCategories.reduce((s, c) => s + c.amount, 0);
        return createMessage(`Discretionary categories in your recorded spending this month total ${formatINR(flexSum)}:\n\n${lines}\n\nTrimming 15–20% from these flexible categories could free roughly ${formatINR(Math.round(flexSum * 0.15))} to ${formatINR(Math.round(flexSum * 0.2))}, assuming current patterns stay similar.`, {
          metrics: [
            { label: "Flexible spend", value: formatINR(flexSum), color: "gold" },
            { label: "Top discretionary", value: flexibleCategories[0].category, color: "blue" },
          ],
          actionCard: { type: "adjust_budget", title: "Review Budgets", subtitle: "Set tighter limits on flexible categories", actionLabel: "Open Budgets", route: "/budgets" },
          followUps: ["Compare this month with last month", "What is my biggest expense category?"],
        });
      }
      return createMessage("I can help make a savings plan. Tell me a target amount, for example “How can I save ₹2,000 next month?” I can compare it with spending recorded in your categories.", {
        actionCard: { type: "deposit_savings", title: "Review Savings", subtitle: "See the savings records you have entered", actionLabel: "Open Savings", route: "/savings" },
        followUps: ["How can I save ₹2,000 next month?", "Where did my money go this month?"],
      });
    }
    const flexibleCategories = snap.topCategories.filter((category) => /food|dining|restaurant|swiggy|zomato|shopping|entertainment|movie|ott|netflix|cab|uber|ola|leisure/i.test(category.category));
    const flexibleTotal = flexibleCategories.reduce((sum, category) => sum + category.amount, 0);
    const dailyTarget = Math.ceil(target / 30);
    const comparison = flexibleTotal > 0
      ? `Your recorded flexible categories total ${formatINR(flexibleTotal)} this month. The target is ${Math.round((target / flexibleTotal) * 100)}% of that amount; this is only a comparison, not a promise that the same spending will happen next month.`
      : "There is no recorded spending in the flexible categories I checked, so I can't point to a specific cutback from this ledger.";
    return createMessage(`For a ${formatINR(target)} target over 30 days, the arithmetic is about ${formatINR(dailyTarget)} per day. ${comparison}\n\nA budget-to-savings sweep records an internal transfer in FinanceOS; it does not move money at your bank.`, {
      metrics: [
        { label: "Target", value: formatINR(target), color: "green" },
        { label: "Daily equivalent", value: `${formatINR(dailyTarget)}/day`, color: "blue" },
        { label: "Recorded flexible spend", value: formatINR(flexibleTotal), color: "gold" },
      ],
      actionCard: { type: "deposit_savings", title: "Savings and budget sweep", subtitle: "Review the in-app savings setup", actionLabel: "Open Savings", route: "/savings" },
      followUps: ["Show my budget progress", "Where did my money go this month?", "Show my savings goals"],
    });
  }

  if (lower.includes("explain my investment") || lower.includes("explain investments") || lower.includes("my portfolio") || lower.includes("investment portfolio") || lower.includes("portfolio performing") || lower.includes("stocks and mutual funds") || lower.includes("investment summary") || lower.includes("fixed deposit")) {
    const informationalNote = "Informational only: this summary uses values saved in FinanceOS and is not investment advice or a guarantee of returns.";
    const recordedValue = snap.holdingsCurrent + snap.totalFDs;
    if (snap.holdings.length === 0 && snap.activeFDs.length === 0) {
      return createMessage(`There are no investment holdings or fixed deposits saved in FinanceOS yet. Add records if you want them included in this summary; no external portfolio is connected.\n\n${informationalNote}`, {
        metrics: [{ label: "Saved holdings", value: "0", color: "blue" }, { label: "Saved fixed deposits", value: "0", color: "gold" }],
        actionCard: { type: "view_investments", title: "Investment records", subtitle: "Add or review the values you track", actionLabel: "Open Investments", route: "/investments" },
      });
    }
    const byClass = new Map<string, number>();
    for (const holding of snap.holdings) {
      const label = (holding.assetClass || "other").replace(/_/g, " ");
      const value = Math.max(0, finiteAmount(holding.quantity) * finiteAmount(holding.currentPrice));
      byClass.set(label, (byClass.get(label) ?? 0) + value);
    }
    const allocationLines = [...byClass.entries()].filter(([, amount]) => amount > 0)
      .map(([label, amount]) => `• ${label}: ${formatINR(amount)} (${recordedValue > 0 ? Math.round((amount / recordedValue) * 100) : 0}%)`);
    if (snap.totalFDs > 0) allocationLines.push(`• Fixed-deposit principal recorded: ${formatINR(snap.totalFDs)}`);
    const returnLine = snap.holdingsInvested > 0
      ? `For holdings with both cost and current values, the recorded difference is ${snap.holdingsGain >= 0 ? "+" : ""}${formatINR(snap.holdingsGain)} (${snap.holdingsGainPercent?.toFixed(1)}%). This uses the prices saved in FinanceOS; check their dates before relying on it.`
      : "A gain or loss isn't available because no holdings cost basis is saved.";
    return createMessage(`Your saved investment and deposit records total ${formatINR(recordedValue)} using current holding values and fixed-deposit principal.\n\n${allocationLines.join("\n")}\n\n${returnLine}\n\n${informationalNote}`, {
      metrics: [
        { label: "Recorded value", value: formatINR(recordedValue), color: "purple" },
        { label: "Holdings cost", value: formatINR(snap.holdingsInvested), color: "blue" },
        { label: "Holdings gain/loss", value: snap.holdingsInvested > 0 ? `${snap.holdingsGain >= 0 ? "+" : ""}${formatINR(snap.holdingsGain)}` : "Unavailable", detail: snap.holdingsGainPercent === null ? undefined : `${snap.holdingsGainPercent.toFixed(1)}%`, color: snap.holdingsGain >= 0 ? "green" : "rose" },
      ],
      actionCard: { type: "view_investments", title: "Investment records", subtitle: "Review holdings and FD details", actionLabel: "Open Investments", route: "/investments" },
      followUps: ["What is my net worth?", "Show my fixed deposits", "How much did I spend this month?"],
    });
  }

  if (lower.includes("upcoming bill") || lower.includes("upcoming recurring") || lower.includes("recurring expense") || lower.includes("bills due") || lower.includes("subscriptions") || lower.includes("payments due")) {
    if (snap.upcomingBillOccurrences.length === 0) {
      return createMessage("No active recurring expense is scheduled in the next 30 days in your saved records. This only checks recurring items you entered.", {
        metrics: [{ label: "Due in next 30 days", value: "0", color: "green" }],
        actionCard: { type: "view_bills", title: "Add a scheduled payment", subtitle: "Record its amount and next due date", actionLabel: "Open Payments", route: "/recurring" },
        followUps: ["Show my budget progress", "Show my account balances"],
      });
    }
    const rows = snap.upcomingBillOccurrences.map((bill) => `• ${bill.name}: ${formatINR(bill.amount)} on ${new Date(`${bill.date}T12:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}`).join("\n");
    return createMessage(`${snap.upcomingBillOccurrences.length} scheduled payment${snap.upcomingBillOccurrences.length === 1 ? "" : "s"} appear in your recurring records for the next 30 days, totaling ${formatINR(snap.upcomingBillsSum)}:\n\n${rows}\n\nThis list does not confirm whether a bill was paid or whether the balance will be available.`, {
      metrics: [
        { label: "Scheduled total", value: formatINR(snap.upcomingBillsSum), color: "rose" },
        { label: "Scheduled items", value: String(snap.upcomingBillOccurrences.length), color: "gold" },
      ],
      actionCard: { type: "view_bills", title: "Recurring payments", subtitle: "Review amounts and due dates", actionLabel: "Open Payments", route: "/recurring" },
      followUps: ["Show my account balances", "How much can I spend this week?"],
    });
  }

  if (lower.includes("emergency fund") || lower.includes("safety net") || lower.includes("reserve")) {
    if (snap.essentialMonthlySpend <= 0) {
      return createMessage("I can't estimate an emergency-fund target from this month's saved essential expenses because none are categorized as rent, utilities, food, health, or similar essentials. Record those expenses first. A common planning starting point is several months of essential costs, adjusted to your situation.", {
        actionCard: { type: "view_transactions", title: "Review essential spending", subtitle: "Categorize the costs you need each month", actionLabel: "Open Activity", route: "/(tabs)/transactions" },
      });
    }
    const target = snap.emergencyFundRequired3M;
    const gap = Math.max(0, target - snap.liquidCash);
    const funded = target > 0 ? Math.min(100, Math.round((snap.liquidCash / target) * 100)) : 0;
    const text = gap > 0
      ? `Using this month's recorded essential expenses, three months would be about ${formatINR(target)}. Your saved bank, cash, and wallet balances are ${formatINR(snap.liquidCash)}, a difference of ${formatINR(gap)}.`
      : `Using this month's recorded essential expenses, three months would be about ${formatINR(target)}. Your saved bank, cash, and wallet balances total ${formatINR(snap.liquidCash)}.`;
    return createMessage(`${text}\n\nThis is a rough planning comparison, not a personalized recommendation. It depends on your records and does not include money held outside those accounts.`, {
      metrics: [
        { label: "Recorded liquid balances", value: formatINR(snap.liquidCash), color: gap > 0 ? "gold" : "green" },
        { label: "3-month estimate", value: formatINR(target), color: "blue" },
        { label: "Covered", value: `${funded}%`, color: gap > 0 ? "rose" : "green" },
      ],
      actionCard: { type: "create_goal", title: "Emergency savings goal", subtitle: `Track a ${formatINR(target)} target`, actionLabel: "Open Goals", route: "/goals" },
      followUps: ["How can I save ₹2,000 next month?", "Show my account balances"],
    });
  }

  if (lower.includes("net worth") || lower.includes("balance sheet") || lower.includes("total wealth")) {
    return createMessage(`Your estimated net worth from saved records is **${formatINR(snap.netWorth)}**.\n\nAssets: ${formatINR(snap.totalAssets)}\n• Bank, cash, and wallet balances: ${formatINR(snap.liquidCash)}\n• Investment holdings: ${formatINR(snap.totalInvestments)}\n• Fixed-deposit principal: ${formatINR(snap.totalFDs)}\n\nLiabilities: ${formatINR(snap.totalLiabilities)}\n• Credit-card balances: ${formatINR(snap.creditCardDebt)}\n• Loans: ${formatINR(snap.loanDebt)}\n\n${ledgerNote}`, {
      metrics: [
        { label: "Estimated net worth", value: formatINR(snap.netWorth), color: "green" },
        { label: "Recorded assets", value: formatINR(snap.totalAssets), color: "blue" },
        { label: "Recorded liabilities", value: formatINR(snap.totalLiabilities), color: "rose" },
      ],
      actionCard: { type: "view_investments", title: "Net worth and assets", subtitle: "Review the entries included in this estimate", actionLabel: "Open overview", route: "/networth" },
      followUps: ["Show my account balances", "Explain my investments", "Show my fixed deposits"],
    });
  }

  if (lower.includes("compare") && (lower.includes("last month") || lower.includes("previous month"))) {
    const expDiff = snap.thisMonthExpense - snap.lastMonthExpense;
    const incDiff = snap.thisMonthIncome - snap.lastMonthIncome;
    const expTrend = expDiff === 0 ? "unchanged compared to" : expDiff > 0 ? `${formatINR(expDiff)} higher than` : `${formatINR(Math.abs(expDiff))} lower than`;
    return createMessage(
      `Month-over-month comparison from saved FinanceOS records:\n\n• This month expenses: ${formatINR(snap.thisMonthExpense)} vs Last month: ${formatINR(snap.lastMonthExpense)} (${expTrend} last month)\n• This month income: ${formatINR(snap.thisMonthIncome)} vs Last month: ${formatINR(snap.lastMonthIncome)}`,
      {
        metrics: [
          { label: "This month spend", value: formatINR(snap.thisMonthExpense), color: "rose" },
          { label: "Last month spend", value: formatINR(snap.lastMonthExpense), color: "blue" },
          { label: "Spend change", value: `${expDiff >= 0 ? "+" : "-"}${formatINR(Math.abs(expDiff))}`, color: expDiff <= 0 ? "green" : "rose" },
          { label: "Income change", value: `${incDiff >= 0 ? "+" : "-"}${formatINR(Math.abs(incDiff))}`, color: incDiff >= 0 ? "green" : "gold" },
        ],
        followUps: ["Where did my money go this month?", "Which expenses can I reduce?"],
      }
    );
  }

  if (lower.includes("biggest expense category") || lower.includes("largest expense category") || lower.includes("highest spending category") || lower.includes("top category")) {
    const top = snap.topCategories[0];
    if (!top) return createMessage("No expense categories are recorded for this month yet.");
    return createMessage(`Your biggest expense category this month is **${top.category}** at ${formatINR(top.amount)}, making up ${top.percent}% of recorded expenses.`, {
      metrics: [
        { label: "Biggest category", value: top.category, color: "gold" },
        { label: "Amount spent", value: formatINR(top.amount), color: "rose" },
        { label: "Share of expenses", value: `${top.percent}%`, color: "blue" },
      ],
      actionCard: { type: "view_transactions", title: `Review ${top.category}`, subtitle: "Inspect individual expenses", actionLabel: "Open Activity", route: "/(tabs)/transactions" },
    });
  }

  if (lower.includes("save this week") || lower.includes("saved this week") || lower.includes("weekly savings")) {
    const weeklyNet = snap.thisWeekIncome - snap.thisWeekExpense;
    return createMessage(`Over the last 7 days in saved records, your income is ${formatINR(snap.thisWeekIncome)} and expenses are ${formatINR(snap.thisWeekExpense)}, for a net saved difference of ${formatINR(weeklyNet)}.`, {
      metrics: [
        { label: "7-day income", value: formatINR(snap.thisWeekIncome), color: "green" },
        { label: "7-day expenses", value: formatINR(snap.thisWeekExpense), color: "rose" },
        { label: "7-day net saved", value: formatINR(weeklyNet), color: weeklyNet >= 0 ? "green" : "rose" },
      ],
    });
  }

  if (lower.includes("largest expense") || lower.includes("biggest expense") || lower.includes("highest expense")) {
    if (!snap.highestExpense) return createMessage("There are no expense transactions saved for this month, so I can't identify a largest one.");
    const transferNote = transferReviewNote(snap.transferLikeExpenseCount);
    return createMessage(`Your largest recorded expense this month is ${formatINR(snap.highestExpense.amount)} in ${snap.highestExpense.category}${snap.highestExpense.merchant ? ` at ${snap.highestExpense.merchant}` : ""}.${transferNote ? ` ${transferNote}` : ""}`, {
      metrics: [{ label: "Largest recorded expense", value: formatINR(snap.highestExpense.amount), color: "gold" }],
      actionCard: { type: "view_transactions", title: "Find this transaction", subtitle: "Open the activity list to review it", actionLabel: "Open Activity", route: "/(tabs)/transactions" },
    });
  }

  if (lower.includes("savings rate") || lower.includes("how much did i save") || lower.includes("saving rate")) {
    if (snap.savingsRate === null) return createMessage("No income is recorded for this month, so a savings rate can't be calculated from this ledger.");
    return createMessage(`Based on this month's saved records, income is ${formatINR(snap.thisMonthIncome)} and expenses are ${formatINR(snap.thisMonthExpense)}. Their difference is ${formatINR(snap.thisMonthIncome - snap.thisMonthExpense)}, or ${snap.savingsRate}% of recorded income. This excludes activity missing from FinanceOS.`, {
      metrics: [
        { label: "Recorded income", value: formatINR(snap.thisMonthIncome), color: "green" },
        { label: "Recorded expenses", value: formatINR(snap.thisMonthExpense), color: "rose" },
        { label: "Difference", value: formatINR(snap.thisMonthIncome - snap.thisMonthExpense), color: "blue" },
        { label: "Rate", value: `${snap.savingsRate}%`, color: "gold" },
      ],
    });
  }

  if (lower.includes("income") || lower.includes("salary") || lower.includes("earned")) {
    return createMessage(snap.incomeRecordCount > 0
      ? `Income saved for this month totals ${formatINR(snap.thisMonthIncome)} across ${snap.incomeRecordCount} record${snap.incomeRecordCount === 1 ? "" : "s"}. ${ledgerNote}`
      : `There is no income transaction saved for this month. That doesn't confirm that no income was received.`, {
      metrics: [{ label: "Recorded income", value: formatINR(snap.thisMonthIncome), color: "green" }, { label: "Records", value: String(snap.incomeRecordCount), color: "blue" }],
      actionCard: { type: "view_transactions", title: "Review income records", subtitle: "Add or correct an entry", actionLabel: "Open Activity", route: "/(tabs)/transactions" },
    });
  }

  if (lower.includes("debt") || lower.includes("loan") || lower.includes("credit card") || lower.includes("liabilit")) {
    return createMessage(`Saved liabilities total ${formatINR(snap.totalLiabilities)}: ${formatINR(snap.creditCardDebt)} in credit-card balances and ${formatINR(snap.loanDebt)} in loans. Check that balances are current; FinanceOS does not confirm these with lenders.`, {
      metrics: [{ label: "Saved liabilities", value: formatINR(snap.totalLiabilities), color: "rose" }, { label: "Credit cards", value: formatINR(snap.creditCardDebt), color: "gold" }, { label: "Loans", value: formatINR(snap.loanDebt), color: "blue" }],
    });
  }

  if (lower.includes("goal")) {
    if (snap.activeGoals.length === 0) return createMessage("There are no savings goals saved yet. Create one with a target and update its progress when you add savings.", {
      actionCard: { type: "create_goal", title: "Create a savings goal", subtitle: "Choose a name and target amount", actionLabel: "Open Goals", route: "/goals" },
    });
    const lines = snap.activeGoals.slice(0, 5).map((goal) => {
      const progress = goal.target > 0 ? Math.min(100, Math.round((goal.current / goal.target) * 100)) : 0;
      return `• ${goal.name}: ${formatINR(goal.current)} of ${formatINR(goal.target)} (${progress}%)`;
    }).join("\n");
    return createMessage(`Here are your saved goals:\n\n${lines}\n\nProgress reflects the amounts entered in FinanceOS; it does not verify a linked bank account.`, {
      metrics: [{ label: "Saved goals", value: String(snap.activeGoals.length), color: "purple" }],
      actionCard: { type: "create_goal", title: "Review your goals", subtitle: "Update targets or recorded progress", actionLabel: "Open Goals", route: "/goals" },
    });
  }

  if (lower.includes("budget")) {
    if (!snap.hasBudgetPlan) return createMessage("No category budgets are saved yet. Add the monthly limits you want to track in Budgets.", {
      actionCard: { type: "adjust_budget", title: "Set category limits", subtitle: "Choose what you want to track", actionLabel: "Open Budgets", route: "/budgets" },
    });
    return createMessage(`Across ${snap.budgetCategoryCount} budget categories, ${formatINR(snap.budgetLeft)} remains for this month based on saved expenses. This excludes categories without a limit.`, {
      metrics: [{ label: "Budget remaining", value: formatINR(snap.budgetLeft), color: "green" }, { label: "Categories set", value: String(snap.budgetCategoryCount), color: "blue" }],
      actionCard: { type: "adjust_budget", title: "Review budgets", subtitle: "Check category limits and spending", actionLabel: "Open Budgets", route: "/budgets" },
    });
  }

  if (lower.includes("account balance") || lower.includes("bank balance") || lower.includes("liquid cash") || lower.includes("cash balance") || lower.includes("money is available") || lower.includes("available balance") || lower.includes("available money")) {
    if (snap.accountsCount === 0) return createMessage("There are no accounts saved in FinanceOS yet, so I can't summarize a balance. Add an account and enter its current balance.", {
      actionCard: { type: "view_transactions", title: "Add an account", subtitle: "Enter the balances you want to track", actionLabel: "Open Accounts", route: "/accounts" },
    });
    return createMessage(`Bank, cash, and wallet balances saved in FinanceOS total ${formatINR(snap.liquidCash)}. This figure is entered in the app and is not checked against your bank.`, {
      metrics: [{ label: "Saved liquid balances", value: formatINR(snap.liquidCash), color: "blue" }, { label: "Accounts saved", value: String(snap.accountsCount), color: "gold" }],
    });
  }

  const category = categoryForQuery(query, snap.topCategories);
  if (category && /spent|spend|expense|food|grocer|shopping|dining|category|cost/i.test(lower)) {
    return createMessage(`You have recorded ${formatINR(category.amount)} in ${category.category} expenses this month, ${category.percent}% of recorded expenses. ${ledgerNote}`, {
      metrics: [{ label: category.category, value: formatINR(category.amount), color: "gold" }, { label: "Share of recorded expenses", value: `${category.percent}%`, color: "blue" }],
      actionCard: { type: "view_transactions", title: `Review ${category.category}`, subtitle: "Find the transactions included here", actionLabel: "Open Activity", route: "/(tabs)/transactions" },
    });
  }

  const absentCategory = /food|dining|restaurant|grocer/.test(lower)
    ? "food or groceries"
    : /shopping|retail/.test(lower)
      ? "shopping"
      : null;
  if (absentCategory && /spent|spend|expense|cost|how much/.test(lower)) {
    return createMessage(`There are no ${absentCategory} expenses recorded for this month. This only describes records saved in FinanceOS; it doesn't confirm that no spending happened.`, {
      metrics: [{ label: `${absentCategory} recorded`, value: "₹0", color: "blue" }],
      actionCard: { type: "view_transactions", title: "Check the activity list", subtitle: "Look for missing or uncategorized entries", actionLabel: "Open Activity", route: "/(tabs)/transactions" },
    });
  }

  return createMessage("I can calculate answers from the records saved in FinanceOS, but I didn't recognize that question. Try asking about spending by category, budgets, account balances, savings rate, goals, investments, debts, or upcoming payments.", {
    followUps: FOLLOW_UPS,
  });
}
