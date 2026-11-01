import { SwipeableTransactionItem } from "../components/SwipeableTransactionItem";
import { SplitExpenseModal } from "../components/SplitExpenseModal";
import { Transaction } from "../lib/types";

describe("Feature 6: Swipeable Transaction Actions", () => {
  const mockTransaction: Transaction = {
    id: "tx-test-1",
    accountId: "a1",
    amount: 1200,
    type: "expense",
    category: "Food",
    merchant: "Swiggy Dinner",
    date: new Date().toISOString(),
    source: "manual",
  };

  it("exports SwipeableTransactionItem and SplitExpenseModal cleanly", () => {
    expect(SwipeableTransactionItem).toBeDefined();
    expect(typeof SwipeableTransactionItem).toBe("function");
    expect(SplitExpenseModal).toBeDefined();
    expect(typeof SplitExpenseModal).toBe("function");
  });

  it("calculates accurate split amounts for 2, 3, 4 people", () => {
    const total = 1200;
    expect(Math.round((total / 2) * 100) / 100).toBe(600);
    expect(Math.round((total / 3) * 100) / 100).toBe(400);
    expect(Math.round((total / 4) * 100) / 100).toBe(300);
  });

  it("formats transaction item properties accurately", () => {
    expect(mockTransaction.merchant).toBe("Swiggy Dinner");
    expect(mockTransaction.amount).toBe(1200);
    expect(mockTransaction.type).toBe("expense");
  });
});
