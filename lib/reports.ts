import { Transaction } from "./types";
import {
  isExpenseCashflowTransaction,
  isIncomeCashflowTransaction,
  isSameLocalMonth,
  monthlyCashFlow,
  parseLedgerDate,
  round2,
  safeNumber,
  summarizeCashflowPeriod,
} from "./finance";

export type CategoryReport = {
  category: string;
  amount: number;
  percent: number;
};

export type AccountReport = {
  accountId: string;
  amount: number;
};

export function monthKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

export function shiftMonth(month: Date, delta: number) {
  return new Date(month.getFullYear(), month.getMonth() + delta, 1);
}

export function monthLabel(month: Date) {
  return month.toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });
}

function isSameMonth(date: string, month: Date) {
  return isSameLocalMonth(date, month);
}

function expenseTransaction(t: Transaction) {
  return isExpenseCashflowTransaction(t);
}

function incomeTransaction(t: Transaction) {
  return isIncomeCashflowTransaction(t);
}

export function monthlyReport(transactions: Transaction[], month = new Date()) {
  const monthTxns = transactions.filter((t) => isSameMonth(t.date, month));
  const summary = summarizeCashflowPeriod(monthTxns);
  const cf = monthlyCashFlow(transactions, month);

  const byCategory = summary.byCategory;
  const total = round2(Object.values(byCategory).reduce((sum, n) => sum + n, 0));

  const categories: CategoryReport[] = Object.entries(byCategory)
    .sort((a, b) => b[1] - a[1])
    .map(([category, amount]) => ({
      category,
      amount: round2(amount),
      percent: total ? (amount / total) * 100 : 0,
    }));

  const topCategories = categories.slice(0, 5).map((x) => [x.category, x.amount] as [string, number]);

  const accountExpenses = summary.byAccount;

  const savings = round2(cf.income - cf.expenses);

  return {
    month: monthKey(month),
    income: cf.income,
    expenses: cf.expenses,
    savings,
    savingsRate: cf.income ? (savings / cf.income) * 100 : 0,
    categories,
    topCategories,
    accountExpenses: Object.entries(accountExpenses)
      .map(([accountId, amount]) => ({
        accountId,
        amount: round2(amount),
      }))
      .sort((a, b) => b.amount - a.amount),
    transactionCount: monthTxns.length,
    incomeTransactionCount: monthTxns.filter((t) => incomeTransaction(t)).length,
    expenseTransactionCount: monthTxns.filter((t) => expenseTransaction(t)).length,
  };
}

export function compareMonths(transactions: Transaction[], month = new Date()) {
  const current = monthlyReport(transactions, month);
  const previous = monthlyReport(transactions, shiftMonth(month, -1));

  const change = (currentValue: number, previousValue: number) => {
    if (previousValue === 0) {
      return currentValue === 0 ? 0 : null;
    }
    return ((currentValue - previousValue) / Math.abs(previousValue)) * 100;
  };

  return {
    current,
    previous,
    incomeChange: change(current.income, previous.income),
    expenseChange: change(current.expenses, previous.expenses),
    savingsChange: change(current.savings, previous.savings),
  };
}

export function recurringExpenseTotal(
  transactions: Transaction[],
  month = new Date(),
  range?: { start: Date; end: Date }
) {
  return round2(
    transactions
      .filter((t) => {
        if (!expenseTransaction(t) || t.source !== "recurring") return false;
        if (range) {
          const d = parseLedgerDate(t.date);
          return d !== null && d.getTime() >= range.start.getTime() && d.getTime() <= range.end.getTime();
        }
        return isSameMonth(t.date, month);
      })
      .reduce((sum, t) => sum + Math.abs(safeNumber(t.amount)), 0)
  );
}

export function anomalyCandidates(transactions: Transaction[]) {
  if (!transactions.length) return [];

  const expenses = transactions.filter((t) => t.type === "expense" || t.type === "fee");
  const avg = expenses.reduce((sum, t) => sum + safeNumber(t.amount), 0) / (expenses.length || 1);

  return expenses
    .filter((t) => safeNumber(t.amount) > Math.max(avg * 3, 5000))
    .sort((a, b) => b.amount - a.amount);
}
