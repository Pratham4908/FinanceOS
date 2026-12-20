import type { Account, Transaction, TransactionType } from "./types";
import { parseLedgerDate } from "./finance";
import { normalizeTransactionTypeValue } from "./normalize";

export type TransactionTypeFilter = "all" | "income" | "expense" | "upi" | "card";
export type TransactionDateRange = "all" | "7days" | "30days" | "month";

export interface TransactionFilters {
  query?: string;
  type?: TransactionTypeFilter;
  category?: string;
  dateRange?: TransactionDateRange;
  selectedDate?: string | null;
  selectedWeek?: string | null;
}

/** Uses a Sunday-based calendar week, scoped by year so week 1 never matches another year. */
export function getTransactionWeekKey(value: string | Date): string | null {
  const date = typeof value === "string" ? parseLedgerDate(value) : value;
  if (!date || !Number.isFinite(date.getTime())) return null;
  const year = date.getFullYear();
  const ordinal = Math.floor((Date.UTC(year, date.getMonth(), date.getDate()) - Date.UTC(year, 0, 1)) / 86_400_000);
  const firstDayOfWeek = new Date(year, 0, 1).getDay();
  const week = Math.floor((ordinal + firstDayOfWeek) / 7) + 1;
  return `${year}-W${String(week).padStart(2, "0")}`;
}

export function getTransactionWeekLabel(key: string): string {
  const match = /^(\d{4})-(W\d{2})$/.exec(key);
  return match ? `${match[2]} · ${match[1]}` : key;
}

export type TransactionCashFlowDirection = "income" | "expense" | null;
export type TransactionDisplayKind = "income" | "transfer" | "expense";

const INCOME_FLOW_TYPES = new Set(["income", "refund", "investment_sell"]);
const EXPENSE_FLOW_TYPES = new Set(["expense", "fee", "liability_payment", "investment_buy"]);

/**
 * Classifies a transaction's normalized cash-flow direction (`"income"` for inflows,
 * `"expense"` for outflows, or `null` for transfers and unrecognized types).
 */
export function transactionCashFlowDirection(
  transaction: { type: TransactionType | string }
): TransactionCashFlowDirection {
  const normalized = normalizeTransactionTypeValue(transaction?.type);
  if (INCOME_FLOW_TYPES.has(normalized)) return "income";
  if (EXPENSE_FLOW_TYPES.has(normalized)) return "expense";
  return null;
}

/**
 * Returns a consistent display category and sign prefix (`+`, `⇄ `, or `-`)
 * for UI amount formatting across screens and modals.
 */
export function getTransactionDisplaySign(
  transaction: { type: TransactionType | string }
): { kind: TransactionDisplayKind; prefix: "+" | "⇄ " | "-" } {
  const normalized = normalizeTransactionTypeValue(transaction?.type);
  if (INCOME_FLOW_TYPES.has(normalized)) {
    return { kind: "income", prefix: "+" };
  }
  if (normalized === "transfer") {
    return { kind: "transfer", prefix: "⇄ " };
  }
  return { kind: "expense", prefix: "-" };
}

function parseTransactionDate(value: string): Date {
  return parseLedgerDate(value) ?? new Date(Number.NaN);
}

function dateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function matchesDateRange(date: Date, range: TransactionDateRange, now: Date): boolean {
  if (range === "all") return true;
  if (!Number.isFinite(date.getTime())) return false;

  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (range === "7days") start.setDate(start.getDate() - 6);
  if (range === "30days") start.setDate(start.getDate() - 29);
  if (range === "month") start.setDate(1);

  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return date.getTime() >= start.getTime() && date.getTime() < end.getTime();
}

export function filterTransactions(
  transactions: Transaction[],
  filters: TransactionFilters,
  now = new Date(),
  accounts: Account[] = [],
): Transaction[] {
  const query = (filters.query || "").trim().toLocaleLowerCase();
  const type = filters.type || "all";
  const category = (filters.category || "all").trim().toLocaleLowerCase();
  const dateRange = filters.dateRange || "all";

  return transactions
    .filter((transaction) => {
      const flowDirection = transactionCashFlowDirection(transaction);
      if (type === "expense" && flowDirection !== "expense") return false;
      if (type === "income" && flowDirection !== "income") return false;
      if (type === "upi" && (transaction.paymentMethod || "").toLocaleLowerCase() !== "upi") return false;
      if (type === "card" && !(transaction.paymentMethod || "").toLocaleLowerCase().includes("card")) return false;

      const date = parseTransactionDate(transaction.date);
      if (!matchesDateRange(date, dateRange, now)) return false;

      if (filters.selectedDate && dateKey(date) !== filters.selectedDate) return false;

      if (filters.selectedWeek) {
        if (getTransactionWeekKey(date) !== filters.selectedWeek) return false;
      }

      if (category !== "all" && (transaction.category || "").trim().toLocaleLowerCase() !== category) return false;

      if (query) {
        const searchableText = [
          transaction.merchant,
          transaction.category,
          transaction.paymentMethod,
          transaction.note,
          String(transaction.amount),
          transaction.id,
          transaction.externalId,
          accounts.find((account) => account.id === transaction.accountId)?.name,
          accounts.find((account) => account.id === transaction.accountId)?.institution,
          accounts.find((account) => account.id === transaction.destinationAccountId)?.name,
          accounts.find((account) => account.id === transaction.destinationAccountId)?.institution,
        ]
          .filter(Boolean)
          .join(" ")
          .toLocaleLowerCase();
        if (!searchableText.includes(query)) return false;
      }

      return true;
    })
    .sort((a, b) => {
      const firstTime = parseTransactionDate(a.date).getTime();
      const secondTime = parseTransactionDate(b.date).getTime();
      if (!Number.isFinite(firstTime)) return Number.isFinite(secondTime) ? 1 : 0;
      if (!Number.isFinite(secondTime)) return -1;
      return secondTime - firstTime;
    });
}
