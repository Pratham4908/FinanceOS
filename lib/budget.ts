import { isReversalTransaction, isSameLocalMonth, parseLedgerDate, resolveReversalTargetCategory, round2, safeNumber } from "./finance";
import { MonthlySavingsSweep, Transaction } from "./types";

export type UnusedBudgetAction = "carry_over" | "transfer_to_savings";

export type Budget = {
  id: string;
  category: string;
  monthlyLimit: number;
  rollover: boolean;
  unusedAction?: UnusedBudgetAction;
  createdAt?: string;
};

export type BudgetSurplusLine = { category: string; unspentAmount: number };

const CATEGORY_ALIAS_MAP: Record<string, string> = {
  food: "food",
  "food & dining": "food",
  groceries: "food",
  bills: "bills",
  "bills & utilities": "bills",
  utilities: "bills",
  healthcare: "healthcare",
  health: "healthcare",
  subscription: "subscriptions",
  subscriptions: "subscriptions",
  other: "other",
  miscellaneous: "other",
  transport: "transport",
  transportation: "transport",
};

export function normalizeBudgetCategoryKey(category: string): string {
  const cleaned = (category || "").trim().toLocaleLowerCase();
  return CATEGORY_ALIAS_MAP[cleaned] || cleaned;
}

export function spendingForBudgetCategory(
  spending: Record<string, number>,
  budgetCategory: string
): number {
  const targetKey = normalizeBudgetCategoryKey(budgetCategory);
  if (!targetKey) return 0;
  let total = 0;
  for (const [key, amount] of Object.entries(spending)) {
    if (normalizeBudgetCategoryKey(key) === targetKey) {
      total += safeNumber(amount);
    }
  }
  return round2(total);
}

/** Returns only the amount assigned to savings; carry-forward budgets never enter this transfer. */
export function calculateSavingsSweepBreakdown(
  budgets: Budget[],
  transactions: Transaction[],
  monthDate: Date,
  availableAmount = Number.POSITIVE_INFINITY
): BudgetSurplusLine[] {
  let remaining =
    availableAmount === Number.POSITIVE_INFINITY
      ? Number.POSITIVE_INFINITY
      : round2(Math.max(0, safeNumber(availableAmount)));
  if (!Number.isFinite(remaining) && remaining !== Number.POSITIVE_INFINITY) return [];
  if (remaining <= 0) return [];

  const spending = spendingByCategory(transactions, monthDate);
  const breakdown: BudgetSurplusLine[] = [];

  for (const budget of budgets) {
    const carriesForward =
      budget.unusedAction === "carry_over" ||
      (budget.rollover && budget.unusedAction !== "transfer_to_savings");
    if (carriesForward) continue;

    const spent = spendingForBudgetCategory(spending, budget.category);
    const surplus = round2(Math.max(0, safeNumber(budget.monthlyLimit) - spent));
    const transferAmount =
      remaining === Number.POSITIVE_INFINITY
        ? surplus
        : round2(Math.min(surplus, remaining));
    if (transferAmount >= 0.01) {
      breakdown.push({ category: budget.category, unspentAmount: transferAmount });
      if (remaining !== Number.POSITIVE_INFINITY) {
        remaining = round2(remaining - transferAmount);
      }
    }
    if (remaining !== Number.POSITIVE_INFINITY && remaining < 0.01) break;
  }

  return breakdown;
}

export type BudgetStatus = {
  spent: number;
  remaining: number;
  percent: number;
  over: boolean;
  daysElapsed: number;
  daysRemaining: number;
  expectedByToday: number;
  pacePercent: number;
  projectedSpend: number;
  projectedRemaining: number;
  forecast: "safe" | "watch" | "over";
  carryOverAmount?: number;
  effectiveLimit?: number;
};

function monthBounds(month = new Date()) {
  const start = new Date(month.getFullYear(), month.getMonth(), 1);
  const end = new Date(month.getFullYear(), month.getMonth() + 1, 0);
  return { start, end };
}

function monthKeyOf(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

export function spendingByCategory(transactions: Transaction[], month = new Date()) {
  const gross: Record<string, number> = {};
  const refunds: Record<string, number> = {};
  const expenseTxns: Transaction[] = [];
  const genericReversals: Transaction[] = [];

  for (const t of transactions) {
    if (!isSameLocalMonth(t.date, month)) continue;
    const cat = t.category || "Other";
    const amt = Math.abs(safeNumber(t.amount));
    if (t.type === "expense" || t.type === "fee") {
      gross[cat] = (gross[cat] || 0) + amt;
      expenseTxns.push(t);
    } else if (t.type === "refund") {
      if (isReversalTransaction(t) && (cat === "Reversal" || cat === "Reversal / Refund" || cat === "Other")) {
        genericReversals.push(t);
      } else {
        refunds[cat] = (refunds[cat] || 0) + amt;
      }
    }
  }

  for (const rev of genericReversals) {
    const remaining = Object.fromEntries(
      Object.entries(gross).map(([cat, amount]) => [cat, Math.max(0, amount - (refunds[cat] || 0))])
    );
    const target = resolveReversalTargetCategory(rev, expenseTxns, remaining);
    if (target) refunds[target] = (refunds[target] || 0) + Math.abs(safeNumber(rev.amount));
  }

  const out: Record<string, number> = {};
  for (const [cat, amount] of Object.entries(gross)) {
    const net = round2(Math.max(0, amount - (refunds[cat] || 0)));
    if (net > 0) out[cat] = net;
  }
  return out;
}

/** Adds spending only for categories that have a budget in the selected month. */
export function spendingWithinBudgets(
  budgets: Budget[],
  transactions: Transaction[],
  month = new Date()
): number {
  const includedCategories = new Set(
    budgets
      .map((budget) => normalizeBudgetCategoryKey(budget.category))
      .filter(Boolean)
  );
  if (includedCategories.size === 0) return 0;

  return round2(
    Object.entries(spendingByCategory(transactions, month)).reduce(
      (total, [category, amount]) =>
        includedCategories.has(normalizeBudgetCategoryKey(category))
          ? total + amount
          : total,
      0
    )
  );
}

export function budgetStatus(
  budget: Budget,
  transactions: Transaction[],
  month = new Date(),
  savingsSweeps: Pick<MonthlySavingsSweep, "month" | "breakdown">[] = []
): BudgetStatus {
  const { end } = monthBounds(month);
  const daysInMonth = end.getDate();

  const now = new Date();
  const isCurrentMonth =
    month.getFullYear() === now.getFullYear() &&
    month.getMonth() === now.getMonth();

  const today = isCurrentMonth ? now.getDate() : daysInMonth;
  const daysElapsed = Math.max(1, Math.min(today, daysInMonth));
  const daysRemaining = Math.max(0, daysInMonth - daysElapsed);

  const isCarryOver =
    budget.unusedAction === "carry_over" ||
    (budget.rollover && budget.unusedAction !== "transfer_to_savings");

  const budgetKey = normalizeBudgetCategoryKey(budget.category);
  const sweptMonths = new Set(
    savingsSweeps
      .filter((sw) =>
        (sw.breakdown || []).some(
          (line) => normalizeBudgetCategoryKey(line.category) === budgetKey && line.unspentAmount > 0
        )
      )
      .map((sw) => sw.month)
  );

  let carryOverAmount = 0;
  if (isCarryOver && safeNumber(budget.monthlyLimit) > 0) {
    const createdDate = parseLedgerDate(budget.createdAt);
    const createdMonthStart = createdDate
      ? new Date(createdDate.getFullYear(), createdDate.getMonth(), 1)
      : null;

    // Legacy budgets without a creation date retain the one-month fallback.
    const monthsDiff = createdMonthStart
      ? Math.max(
          0,
          (month.getFullYear() - createdMonthStart.getFullYear()) * 12 +
            (month.getMonth() - createdMonthStart.getMonth())
        )
      : 1;
    const maxLookback = monthsDiff;
    const transactionsByMonth = new Map<string, Transaction[]>();
    for (const transaction of transactions) {
      const date = parseLedgerDate(transaction.date);
      if (!date) continue;
      const key = monthKeyOf(date);
      const bucket = transactionsByMonth.get(key) || [];
      bucket.push(transaction);
      transactionsByMonth.set(key, bucket);
    }
    let runningCarry = 0;
    for (let offset = maxLookback; offset >= 1; offset--) {
      const targetMonth = new Date(month.getFullYear(), month.getMonth() - offset, 1);
      if (createdMonthStart && targetMonth < createdMonthStart) {
        runningCarry = 0;
        continue;
      }
      const key = monthKeyOf(targetMonth);
      if (sweptMonths.has(key)) {
        runningCarry = 0;
        continue;
      }
      const mSpending = spendingByCategory(transactionsByMonth.get(key) || [], targetMonth);
      const mSpent = spendingForBudgetCategory(mSpending, budget.category);
      runningCarry = round2(Math.max(0, safeNumber(budget.monthlyLimit) + runningCarry - mSpent));
    }
    carryOverAmount = runningCarry;
  }

  const effectiveLimit = round2(safeNumber(budget.monthlyLimit) + carryOverAmount);
  const spent = spendingForBudgetCategory(spendingByCategory(transactions, month), budget.category);
  const remaining = round2(effectiveLimit - spent);
  const percent = effectiveLimit > 0 ? Math.min(100, (spent / effectiveLimit) * 100) : 0;
  const expectedByToday = round2(effectiveLimit * (daysElapsed / daysInMonth));
  const pacePercent = expectedByToday > 0 ? (spent / expectedByToday) * 100 : 0;
  const dailySpend = spent / daysElapsed;
  const projectedSpend = round2(isCurrentMonth ? dailySpend * daysInMonth : spent);
  const projectedRemaining = round2(effectiveLimit - projectedSpend);

  let forecast: BudgetStatus["forecast"] = "safe";
  if (projectedSpend > effectiveLimit || remaining < 0) {
    forecast = "over";
  } else if (pacePercent >= 90 || projectedSpend >= effectiveLimit * 0.9) {
    forecast = "watch";
  }

  return {
    spent,
    remaining,
    percent,
    over: remaining < 0,
    daysElapsed,
    daysRemaining,
    expectedByToday,
    pacePercent,
    projectedSpend,
    projectedRemaining,
    forecast,
    carryOverAmount,
    effectiveLimit,
  };
}

export function budgetForecastMessage(status: BudgetStatus) {
  if (status.forecast === "over") {
    return `At the current pace, spending may reach ${Math.round(status.projectedSpend)} this month.`;
  }
  if (status.forecast === "watch") {
    return "Spending is running close to the monthly budget pace.";
  }
  return "Spending is currently within a healthy pace.";
}
