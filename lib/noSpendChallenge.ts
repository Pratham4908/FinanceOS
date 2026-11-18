import { Transaction } from "./types";

export type DaySpendStatus = "no_spend" | "moderate" | "overspend" | "future";

export interface CalendarDaySpend {
  date: string;
  dayOfMonth: number;
  dayOfWeek: number;
  status: DaySpendStatus;
  amountSpent: number;
  budgetLimit: number;
  transactionCount: number;
}

export interface NoSpendMonthSummary {
  monthName: string;
  month: number;
  year: number;
  totalDays: number;
  noSpendDaysCount: number;
  moderateDaysCount: number;
  overspendDaysCount: number;
  currentNoSpendStreak: number;
  longestNoSpendStreak: number;
  totalTransactions: number;
  totalSpend: number;
  days: CalendarDaySpend[];
}

export function generateNoSpendMonthData(
  year: number = new Date().getFullYear(),
  month: number = new Date().getMonth(),
  transactions: Transaction[] = [],
  monthlyBudget = 0,
  referenceDate = new Date(),
): NoSpendMonthSummary {
  const dateObj = new Date(year, month, 1);
  const monthName = dateObj.toLocaleString("en-IN", { month: "long" });
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const today = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate());
  const dailyBudget = monthlyBudget > 0 ? monthlyBudget / daysInMonth : 0;
  const days: CalendarDaySpend[] = [];
  let noSpendCount = 0;
  let moderateCount = 0;
  let overspendCount = 0;
  let currentStreak = 0;
  let longestStreak = 0;
  let tempStreak = 0;
  let totalTransactions = 0;
  let totalSpend = 0;

  for (let day = 1; day <= daysInMonth; day++) {
    const start = new Date(year, month, day);
    const end = new Date(year, month, day + 1);
    const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    const rows = transactions.filter((transaction) => {
      const date = new Date(transaction.date);
      return Number.isFinite(date.getTime()) && date >= start && date < end &&
        (transaction.type === "expense" || transaction.type === "fee");
    });
    const amountSpent = rows.reduce((sum, transaction) => sum + transaction.amount, 0);
    const isFuture = start > today;
    let status: DaySpendStatus = "future";

    if (!isFuture) {
      if (amountSpent === 0) {
        status = "no_spend";
        noSpendCount++;
        tempStreak++;
        longestStreak = Math.max(longestStreak, tempStreak);
      } else if (dailyBudget > 0 && amountSpent > dailyBudget) {
        status = "overspend";
        overspendCount++;
        tempStreak = 0;
      } else {
        status = "moderate";
        moderateCount++;
        tempStreak = 0;
      }
      totalTransactions += rows.length;
      totalSpend += amountSpent;
    }

    days.push({
      date: dateStr,
      dayOfMonth: day,
      dayOfWeek: start.getDay(),
      status,
      amountSpent,
      budgetLimit: dailyBudget,
      transactionCount: rows.length,
    });
  }

  const todayRow = days[today.getDate() - 1];
  if (year === today.getFullYear() && month === today.getMonth() && todayRow?.status === "no_spend") {
    currentStreak = tempStreak;
  }

  return {
    monthName,
    month,
    year,
    totalDays: daysInMonth,
    noSpendDaysCount: noSpendCount,
    moderateDaysCount: moderateCount,
    overspendDaysCount: overspendCount,
    currentNoSpendStreak: currentStreak,
    longestNoSpendStreak: Math.max(longestStreak, currentStreak),
    totalTransactions,
    totalSpend,
    days,
  };
}
