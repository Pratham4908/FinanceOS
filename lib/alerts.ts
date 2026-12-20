import { budgetStatus, Budget } from "./budget";
import { isSameLocalMonth, parseLedgerDate } from "./finance";
import { Account, Goal, MonthlySavingsSweep, Transaction } from "./types";

export type AlertItem = {
  id: string;
  title: string;
  message: string;
  severity: "info" | "warning" | "critical";
  createdAt: string;
  read: boolean;
};

export type AlertBudget = {
  id: string;
  category: string;
  monthlyLimit: number;
  rollover: boolean;
  unusedAction?: "carry_over" | "transfer_to_savings";
  createdAt?: string;
};

export type AlertRecurring = {
  id: string;
  name: string;
  accountId: string;
  amount: number;
  type: "income" | "expense";
  category: string;
  merchant?: string;
  frequency: "weekly" | "monthly" | "yearly";
  nextRun: string;
  active: boolean;
};

export type AlertPreferences = {
  largeTx?: boolean;
  budget?: boolean;
  lowBalance?: boolean;
  goalDeadline?: boolean;
  recurringDue?: boolean;
  topCategory?: boolean;
  reconciliationNotices?: boolean;
};

const daysBetween = (a: Date, b: Date) => {
  if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return Number.NaN;
  const endOfTargetDay = new Date(a.getFullYear(), a.getMonth(), a.getDate(), 23, 59, 59, 999);
  const startOfNowDay = new Date(b.getFullYear(), b.getMonth(), b.getDate(), 0, 0, 0, 0);
  return Math.round((endOfTargetDay.getTime() - startOfNowDay.getTime()) / (1000 * 60 * 60 * 24));
};

export function buildAlerts(
  transactions: Transaction[],
  budgets: AlertBudget[] = [],
  accounts: Account[] = [],
  goals: Goal[] = [],
  recurring: AlertRecurring[] = [],
  prefs?: AlertPreferences,
  previousAlerts: AlertItem[] = [],
  savingsSweeps: Pick<MonthlySavingsSweep, "month" | "breakdown">[] = []
): AlertItem[] {
  const out: AlertItem[] = [];
  const now = new Date();
  const readIds = new Set(previousAlerts.filter((a) => a.read).map((a) => a.id));

  const enableLargeTx = prefs?.largeTx !== false;
  const enableBudget = prefs?.budget !== false;
  const enableLowBalance = prefs?.lowBalance !== false;
  const enableGoalDeadline = prefs?.goalDeadline !== false;
  const enableRecurringDue = prefs?.recurringDue !== false;
  const enableTopCategory = prefs?.topCategory !== false;

  const expenses = transactions.filter((t) => t.type === "expense" || t.type === "fee");
  const thirtyDaysAgoMs = now.getTime() - 30 * 86_400_000;

  /*
   * 1. LARGE TRANSACTIONS (recent 30 days)
   */
  if (enableLargeTx) {
    const avg = expenses.reduce((sum, t) => sum + t.amount, 0) / (expenses.length || 1);

    expenses
      .filter((t) => {
        const d = parseLedgerDate(t.date);
        return d && d.getTime() >= thirtyDaysAgoMs && t.amount > Math.max(avg * 4, 10000);
      })
      .slice(0, 5)
      .forEach((t) => {
        out.push({
          id: `anomaly_${t.id}`,
          title: "Large transaction detected",
          message: `${t.merchant || t.category} is significantly above your normal transaction size.`,
          severity: "warning",
          createdAt: t.date,
          read: readIds.has(`anomaly_${t.id}`),
        });
      });
  }

  /*
   * 2. BUDGET ALERTS (rollover-aware)
   */
  if (enableBudget) {
    for (const b of budgets) {
      if (b.monthlyLimit <= 0) continue;

      const status = budgetStatus(b as Budget, transactions, now, savingsSweeps);
      const effectiveLimit = status.effectiveLimit ?? b.monthlyLimit;
      if (effectiveLimit <= 0) continue;

      const ratio = status.spent / effectiveLimit;

      if (ratio >= 1) {
        const id = `budget_exceeded_${b.id}`;
        out.push({
          id,
          title: `${b.category} budget exceeded`,
          message: `You are over the monthly limit by ₹${(status.spent - effectiveLimit).toFixed(0)}.`,
          severity: "critical",
          createdAt: now.toISOString(),
          read: readIds.has(id),
        });
      } else if (ratio >= 0.8) {
        const id = `budget_warning_${b.id}`;
        out.push({
          id,
          title: `${b.category} budget almost full`,
          message: `You have used ${Math.round(ratio * 100)}% of this month's budget.`,
          severity: "warning",
          createdAt: now.toISOString(),
          read: readIds.has(id),
        });
      }
    }
  }

  /*
   * 3. LOW ACCOUNT BALANCE
   */
  if (enableLowBalance) {
    for (const account of accounts) {
      if (account.type === "credit_card" || account.type === "investment") continue;

      if (account.balance < 5000) {
        const id = `low_balance_${account.id}`;
        out.push({
          id,
          title: "Low account balance",
          message: `${account.name} has only ₹${account.balance.toFixed(0)} available.`,
          severity: account.balance < 1000 ? "critical" : "warning",
          createdAt: now.toISOString(),
          read: readIds.has(id),
        });
      }
    }
  }

  /*
   * 4. GOAL DEADLINE
   */
  if (enableGoalDeadline) {
    for (const goal of goals) {
      if (!goal.deadline || goal.current >= goal.target) continue;

      const deadline = parseLedgerDate(goal.deadline);
      if (!deadline) continue;
      const days = daysBetween(deadline, now);

      if (Number.isFinite(days) && days >= 0 && days <= 30) {
        const remaining = Math.max(0, goal.target - goal.current);
        const id = `goal_deadline_${goal.id}`;

        out.push({
          id,
          title: "Goal deadline approaching",
          message: `${goal.name} has ₹${remaining.toFixed(0)} remaining with ${days} day${days === 1 ? "" : "s"} left.`,
          severity: days <= 7 ? "critical" : "warning",
          createdAt: now.toISOString(),
          read: readIds.has(id),
        });
      }
    }
  }

  /*
   * 5. RECURRING PAYMENT DUE
   */
  if (enableRecurringDue) {
    for (const rule of recurring) {
      if (!rule.active || rule.type !== "expense") continue;

      const next = parseLedgerDate(rule.nextRun);
      if (!next) continue;
      const days = daysBetween(next, now);

      if (Number.isFinite(days) && days >= 0 && days <= 7) {
        const id = `recurring_due_${rule.id}`;
        out.push({
          id,
          title: "Recurring payment due soon",
          message: `${rule.name} of ₹${rule.amount.toFixed(0)} is due in ${days} day${days === 1 ? "" : "s"}.`,
          severity: days <= 1 ? "critical" : "info",
          createdAt: now.toISOString(),
          read: readIds.has(id),
        });
      }
    }
  }

  /*
   * 6. TOP SPENDING CATEGORY
   */
  if (enableTopCategory) {
    const categoryTotals = expenses.reduce<Record<string, number>>((acc, t) => {
      if (isSameLocalMonth(t.date, now)) {
        const cat = t.category || "Other";
        acc[cat] = (acc[cat] || 0) + t.amount;
      }
      return acc;
    }, {});

    const top = Object.entries(categoryTotals).sort((a, b) => b[1] - a[1])[0];

    if (top && top[1] > 0) {
      out.push({
        id: "top_category",
        title: "Top spending category",
        message: `${top[0]} is your largest spending category this month.`,
        severity: "info",
        createdAt: now.toISOString(),
        read: readIds.has("top_category"),
      });
    }
  }

  return out;
}
