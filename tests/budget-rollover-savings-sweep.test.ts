import { budgetStatus, Budget, calculateSavingsSweepBreakdown, spendingWithinBudgets } from "../lib/budget";
import { Transaction } from "../lib/types";
import { parseFinancialSMS } from "../lib/smsTracker";

describe("Budget Two-Option Rollover & Savings Sweep System", () => {
  it("counts only transactions in categories that have a budget", () => {
    const budgets: Budget[] = [
      { id: "food", category: "Food", monthlyLimit: 200, rollover: false },
    ];
    const transactions: Transaction[] = [
      { id: "food-tx", accountId: "a1", amount: 40, type: "expense", category: " food ", date: "2026-07-10T12:00:00Z", source: "manual" },
      { id: "rent-tx", accountId: "a1", amount: 500, type: "expense", category: "Rent", date: "2026-07-10T12:00:00Z", source: "manual" },
      { id: "food-fee", accountId: "a1", amount: 5, type: "fee", category: "Food", date: "2026-07-11T12:00:00Z", source: "manual" },
    ];

    expect(spendingWithinBudgets(budgets, transactions, new Date("2026-07-20T12:00:00Z"))).toBe(45);
    expect(spendingWithinBudgets([], transactions, new Date("2026-07-20T12:00:00Z"))).toBe(0);
  });

  it("carries over unspent budget to increase next month's effective limit when option is carry_over", () => {
    const budget: Budget = {
      id: "b1",
      category: "Food",
      monthlyLimit: 10000,
      rollover: true,
      unusedAction: "carry_over",
    };

    const prevMonthDate = new Date();
    prevMonthDate.setMonth(prevMonthDate.getMonth() - 1);
    const prevMonthIso = prevMonthDate.toISOString().slice(0, 7);

    const txns: Transaction[] = [
      {
        id: "t1",
        accountId: "a1",
        amount: 6000,
        type: "expense",
        category: "Food",
        date: `${prevMonthIso}-15T12:00:00Z`,
        source: "manual",
      },
      {
        id: "t2",
        accountId: "a1",
        amount: 4000,
        type: "expense",
        category: "Food",
        date: new Date().toISOString(),
        source: "manual",
      },
    ];

    const status = budgetStatus(budget, txns, new Date());
    expect(status.carryOverAmount).toBe(4000); // 10000 - 6000 from prev month
    expect(status.effectiveLimit).toBe(14000); // 10000 + 4000
    expect(status.spent).toBe(4000);
    expect(status.remaining).toBe(10000); // 14000 - 4000
    expect(status.over).toBe(false);
  });

  it("does not increase current month limit when option is transfer_to_savings", () => {
    const budget: Budget = {
      id: "b2",
      category: "Shopping",
      monthlyLimit: 10000,
      rollover: false,
      unusedAction: "transfer_to_savings",
    };

    const prevMonthDate = new Date();
    prevMonthDate.setMonth(prevMonthDate.getMonth() - 1);
    const prevMonthIso = prevMonthDate.toISOString().slice(0, 7);

    const txns: Transaction[] = [
      {
        id: "t1",
        accountId: "a1",
        amount: 3000,
        type: "expense",
        category: "Shopping",
        date: `${prevMonthIso}-10T12:00:00Z`,
        source: "manual",
      },
    ];

    const status = budgetStatus(budget, txns, new Date());
    expect(status.carryOverAmount).toBe(0);
    expect(status.effectiveLimit).toBe(10000);
  });

  it("includes only savings-directed surplus and caps it to available funds", () => {
    const budgets: Budget[] = [
      { id: "b1", category: "Food", monthlyLimit: 100, rollover: false, unusedAction: "transfer_to_savings" },
      { id: "b2", category: "Travel", monthlyLimit: 500, rollover: true, unusedAction: "carry_over" },
    ];
    const transactions: Transaction[] = [{
      id: "t1", accountId: "a1", amount: 25, type: "expense", category: "Food",
      date: "2026-07-10T12:00:00Z", source: "manual",
    }];

    expect(calculateSavingsSweepBreakdown(budgets, transactions, new Date("2026-07-31T12:00:00Z"), 50)).toEqual([
      { category: "Food", unspentAmount: 50 },
    ]);
    expect(calculateSavingsSweepBreakdown(budgets, transactions, new Date("2026-07-31T12:00:00Z"), 0)).toEqual([]);
  });

  it("parses date, UPI merchant, and bank from Indian transaction SMS accurately", () => {
    const rawSms =
      "Dear Customer, Rs. 1,250.00 debited from A/C **9081 to ZOMATO on 22-Nov-26 via UPI. Ref 4291802912. Avail Bal: Rs 45,200.00.";
    const parsed = parseFinancialSMS(rawSms, "HDFCBK");

    expect(parsed).not.toBeNull();
    expect(parsed?.amount).toBe(1250);
    expect(parsed?.type).toBe("expense");
    expect(parsed?.merchant).toBe("Zomato");
    expect(parsed?.category).toBe("Food");
    expect(parsed?.accountTail).toBe("9081");
    expect(parsed?.bankName).toBe("HDFC Bank");
    expect(parsed?.paymentMethod).toBe("UPI");
  });

  it("matches alias category names like Food & Dining and Groceries against Food budget", () => {
    const budgets: Budget[] = [
      { id: "b-food", category: "Food", monthlyLimit: 5000, rollover: false, unusedAction: "transfer_to_savings" },
    ];
    const transactions: Transaction[] = [
      { id: "t1", accountId: "a1", amount: 1200, type: "expense", category: "Food & Dining", date: "2026-07-10T12:00:00Z", source: "manual" },
      { id: "t2", accountId: "a1", amount: 800, type: "expense", category: "Groceries", date: "2026-07-12T12:00:00Z", source: "manual" },
    ];

    const status = budgetStatus(budgets[0], transactions, new Date("2026-07-20T12:00:00Z"));
    expect(status.spent).toBe(2000);
    expect(status.remaining).toBe(3000);
    expect(calculateSavingsSweepBreakdown(budgets, transactions, new Date("2026-07-31T12:00:00Z"))).toEqual([
      { category: "Food", unspentAmount: 3000 },
    ]);
  });
});
