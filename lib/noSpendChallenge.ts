export type DaySpendStatus = "no_spend" | "moderate" | "overspend" | "future";

export interface CalendarDaySpend {
  date: string; // YYYY-MM-DD
  dayOfMonth: number;
  dayOfWeek: number; // 0 = Sun, 1 = Mon ...
  status: DaySpendStatus;
  amountSpent: number;
  budgetLimit: number;
  transactionCount: number;
}

export interface NoSpendMonthSummary {
  monthName: string;
  year: number;
  totalDays: number;
  noSpendDaysCount: number;
  moderateDaysCount: number;
  overspendDaysCount: number;
  currentNoSpendStreak: number;
  longestNoSpendStreak: number;
  totalSavedEstimate: number;
  days: CalendarDaySpend[];
}

export function generateNoSpendMonthData(
  year: number = new Date().getFullYear(),
  month: number = new Date().getMonth()
): NoSpendMonthSummary {
  const dateObj = new Date(year, month, 1);
  const monthName = dateObj.toLocaleString("en-IN", { month: "long" });
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const today = new Date();

  const days: CalendarDaySpend[] = [];
  let noSpendCount = 0;
  let moderateCount = 0;
  let overspendCount = 0;
  let currentStreak = 0;
  let longestStreak = 0;
  let tempStreak = 0;

  for (let d = 1; d <= daysInMonth; d++) {
    const currentDayDate = new Date(year, month, d);
    const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    const dayOfWeek = currentDayDate.getDay();

    if (currentDayDate > today) {
      days.push({
        date: dateStr,
        dayOfMonth: d,
        dayOfWeek,
        status: "future",
        amountSpent: 0,
        budgetLimit: 1200,
        transactionCount: 0,
      });
      continue;
    }

    // Deterministic simulation based on day
    const seed = (d * 17 + month * 31) % 10;
    let status: DaySpendStatus = "no_spend";
    let spent = 0;
    let txCount = 0;

    if (seed < 4) {
      // 40% zero spend days
      status = "no_spend";
      spent = 0;
      txCount = 0;
      noSpendCount++;
      tempStreak++;
      if (tempStreak > longestStreak) longestStreak = tempStreak;
    } else if (seed < 8) {
      // 40% moderate spend days
      status = "moderate";
      spent = 450 + (seed * 85);
      txCount = 2;
      moderateCount++;
      tempStreak = 0;
    } else {
      // 20% overspend days
      status = "overspend";
      spent = 2400 + (seed * 220);
      txCount = 4;
      overspendCount++;
      tempStreak = 0;
    }

    days.push({
      date: dateStr,
      dayOfMonth: d,
      dayOfWeek,
      status,
      amountSpent: spent,
      budgetLimit: 1200,
      transactionCount: txCount,
    });
  }

  currentStreak = tempStreak;

  return {
    monthName,
    year,
    totalDays: daysInMonth,
    noSpendDaysCount: noSpendCount,
    moderateDaysCount: moderateCount,
    overspendDaysCount: overspendCount,
    currentNoSpendStreak: currentStreak,
    longestNoSpendStreak: Math.max(longestStreak, currentStreak),
    totalSavedEstimate: noSpendCount * 1200,
    days,
  };
}

