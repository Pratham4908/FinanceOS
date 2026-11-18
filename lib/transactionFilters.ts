import type { Transaction } from "./types";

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

function parseTransactionDate(value: string): Date {
  return new Date(value);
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
): Transaction[] {
  const query = (filters.query || "").trim().toLocaleLowerCase();
  const type = filters.type || "all";
  const category = (filters.category || "all").trim().toLocaleLowerCase();
  const dateRange = filters.dateRange || "all";

  return transactions
    .filter((transaction) => {
      if (type === "expense" && transaction.type !== "expense") return false;
      if (type === "income" && transaction.type !== "income") return false;
      if (type === "upi" && (transaction.paymentMethod || "").toLocaleLowerCase() !== "upi") return false;
      if (type === "card" && !(transaction.paymentMethod || "").toLocaleLowerCase().includes("card")) return false;

      const date = parseTransactionDate(transaction.date);
      if (!matchesDateRange(date, dateRange, now)) return false;

      if (filters.selectedDate && dateKey(date) !== filters.selectedDate) return false;

      if (filters.selectedWeek) {
        const firstJanuary = new Date(date.getFullYear(), 0, 1);
        const weekNumber = Math.ceil(
          ((date.getTime() - firstJanuary.getTime()) / 86400000 + firstJanuary.getDay() + 1) / 7,
        );
        if (`W${weekNumber}` !== filters.selectedWeek) return false;
      }

      if (category !== "all" && (transaction.category || "").trim().toLocaleLowerCase() !== category) return false;

      if (query) {
        const searchableText = [
          transaction.merchant,
          transaction.category,
          transaction.paymentMethod,
          transaction.note,
          String(transaction.amount),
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
