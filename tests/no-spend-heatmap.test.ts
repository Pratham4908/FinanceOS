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

  it("shows no expense entries without estimating money saved", () => {
    const data = generateNoSpendMonthData(2026, 0);
    expect(data.noSpendDaysCount).toBe(31);
    expect(data.totalSpend).toBe(0);
    expect(data.totalTransactions).toBe(0);
  });

  it("groups actual expense rows and uses the supplied monthly budget", () => {
    const rows = [
      { id: "tx-1", accountId: "a1", date: new Date(2026, 10, 1, 12).toISOString(), amount: 50, type: "expense" as const, category: "Food", source: "manual" as const },
      { id: "tx-2", accountId: "a1", date: new Date(2026, 10, 2, 12).toISOString(), amount: 200, type: "expense" as const, category: "Bills", source: "manual" as const },
      { id: "tx-3", accountId: "a1", date: new Date(2026, 10, 2, 13).toISOString(), amount: 20, type: "income" as const, category: "Salary", source: "manual" as const },
    ];
    const data = generateNoSpendMonthData(2026, 10, rows, 3100, new Date(2026, 10, 2, 18));

    expect(data.days[0].amountSpent).toBe(50);
    expect(data.days[0].status).toBe("moderate");
    expect(data.days[1].amountSpent).toBe(200);
    expect(data.days[1].status).toBe("overspend");
    expect(data.totalSpend).toBe(250);
    expect(data.totalTransactions).toBe(2);
  });
});

