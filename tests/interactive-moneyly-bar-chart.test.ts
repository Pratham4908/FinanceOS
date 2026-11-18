import {
  InteractiveMoneylyBarChart,
  BarDataPoint,
  buildTransactionPeriodData,
} from "../components/InteractiveMoneylyBarChart";
import { Transaction } from "../lib/types";

describe("InteractiveMoneylyBarChart", () => {
  it("exports component and types cleanly", () => {
    expect(InteractiveMoneylyBarChart).toBeDefined();
    expect(typeof InteractiveMoneylyBarChart).toBe("function");
  });

  it("builds current period data from saved transactions and leaves empty periods at zero", () => {
    const tx = (id: string, date: Date, amount: number, type: Transaction["type"], category: string): Transaction => ({
      id,
      accountId: "account-1",
      date: date.toISOString(),
      amount,
      type,
      category,
      source: "manual",
    });
    const rows = [
      tx("expense-1", new Date(2026, 10, 9, 12), 125, "expense", "Food"),
      tx("expense-2", new Date(2026, 10, 9, 13), 75, "fee", "Fees"),
      tx("income-1", new Date(2026, 10, 9, 14), 500, "income", "Salary"),
    ];
    const weeklyExpenses = buildTransactionPeriodData(rows, "Weekly", "expense", new Date(2026, 10, 9, 15));
    const weeklyIncome = buildTransactionPeriodData(rows, "Weekly", "income", new Date(2026, 10, 9, 15));
    const monthlyExpenses = buildTransactionPeriodData(rows, "Monthly", "expense", new Date(2026, 10, 9, 15));
    const empty = buildTransactionPeriodData([], "Daily", "expense", new Date(2026, 10, 9, 15));

    expect(weeklyExpenses.at(-1)?.amount).toBe(200);
    expect(weeklyExpenses.at(-1)?.category).toBe("Food");
    expect(weeklyIncome.at(-1)?.amount).toBe(500);
    expect(monthlyExpenses.at(-1)?.amount).toBe(200);
    expect(empty.every((point) => point.amount === 0)).toBe(true);
  });
});
