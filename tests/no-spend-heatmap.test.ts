import {
  generateNoSpendMonthData,
  DaySpendStatus,
  CalendarDaySpend,
} from "../lib/noSpendChallenge";

describe("Feature 21: No-Spend Challenge Calendar Heatmap", () => {
  it("generates data for current month with correct total days", () => {
    const summary = generateNoSpendMonthData(2026, 9); // October 2026 (0-indexed month 9)
    expect(summary.totalDays).toBe(31);
    expect(summary.monthName.toLowerCase()).toContain("october");
    expect(summary.year).toBe(2026);
    expect(summary.days.length).toBe(31);
  });

  it("handles leap year February correctly", () => {
    const leapFeb = generateNoSpendMonthData(2024, 1); // Feb 2024
    expect(leapFeb.totalDays).toBe(29);
    expect(leapFeb.days.length).toBe(29);

    const normalFeb = generateNoSpendMonthData(2025, 1); // Feb 2025
    expect(normalFeb.totalDays).toBe(28);
    expect(normalFeb.days.length).toBe(28);
  });

  it("classifies spend categories properly", () => {
    const data = generateNoSpendMonthData(2026, 0); // Jan 2026
    const validStatuses: DaySpendStatus[] = ["no_spend", "moderate", "overspend", "future"];

    data.days.forEach((day: CalendarDaySpend) => {
      expect(validStatuses).toContain(day.status);
      expect(day.dayOfMonth).toBeGreaterThanOrEqual(1);
      expect(day.dayOfMonth).toBeLessThanOrEqual(31);
      expect(day.dayOfWeek).toBeGreaterThanOrEqual(0);
      expect(day.dayOfWeek).toBeLessThanOrEqual(6);

      if (day.status === "no_spend") {
        expect(day.amountSpent).toBe(0);
        expect(day.transactionCount).toBe(0);
      } else if (day.status === "moderate") {
        expect(day.amountSpent).toBeGreaterThan(0);
        expect(day.amountSpent).toBeLessThanOrEqual(day.budgetLimit);
      } else if (day.status === "overspend") {
        expect(day.amountSpent).toBeGreaterThan(day.budgetLimit);
      }
    });
  });

  it("calculates streaks and estimated savings correctly", () => {
    const data = generateNoSpendMonthData(2026, 0);
    expect(data.noSpendDaysCount).toBeGreaterThanOrEqual(0);
    expect(data.longestNoSpendStreak).toBeGreaterThanOrEqual(0);
    expect(data.totalSavedEstimate).toBe(data.noSpendDaysCount * 1200);
  });
});

