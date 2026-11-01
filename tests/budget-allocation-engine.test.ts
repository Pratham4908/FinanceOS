import {
  calculateBudgetAllocation,
  categorizeTransaction,
} from "../lib/budgetAllocationEngine";
import { Transaction } from "../lib/types";

describe("Feature 47: 50/30/20 & Zero-Based Budgeting Dynamic Allocator", () => {
  it("categorizes transactions into Needs, Wants, and Savings correctly", () => {
    const rentTx: Transaction = {
      id: "tx-rent",
      accountId: "a1",
      amount: 25000,
      type: "expense",
      category: "Housing Rent",
      date: "2026-10-01",
      source: "manual",
    };

    const diningTx: Transaction = {
      id: "tx-dine",
      accountId: "a1",
      amount: 1500,
      type: "expense",
      category: "Food & Dining",
      merchant: "Barbeque Nation",
      date: "2026-10-02",
      source: "manual",
    };

    const sipTx: Transaction = {
      id: "tx-sip",
      accountId: "a1",
      amount: 10000,
      type: "expense",
      category: "Mutual Funds SIP",
      date: "2026-10-05",
      source: "manual",
    };

    expect(categorizeTransaction(rentTx)).toBe("needs");
    expect(categorizeTransaction(diningTx)).toBe("wants");
    expect(categorizeTransaction(sipTx)).toBe("savings");
  });

  it("calculates 50/30/20 breakdown and detects excess wants", () => {
    const transactions: Transaction[] = [
      {
        id: "tx-1",
        accountId: "a1",
        amount: 35000, // 35% needs
        type: "expense",
        category: "Rent & Utilities",
        date: "2026-10-01",
        source: "manual",
      },
      {
        id: "tx-2",
        accountId: "a1",
        amount: 40000, // 40% wants (exceeds 30%!)
        type: "expense",
        category: "Shopping & Travel",
        date: "2026-10-02",
        source: "manual",
      },
    ];

    const report = calculateBudgetAllocation(100000, transactions);

    expect(report.needs.actualPct).toBe(35);
    expect(report.needs.status).toBe("optimal");

    expect(report.wants.actualPct).toBe(40);
    expect(report.wants.status).toBe("exceeded");
    expect(report.rebalanceAdvice).toContain("Wants are taking 40%");

    // Residual savings: 100k - (35k + 40k) = 25k (25%)
    expect(report.savings.actualPct).toBe(25);
    expect(report.savings.status).toBe("optimal");
  });
});

