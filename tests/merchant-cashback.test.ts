import { analyzeMerchantCashback } from "../lib/merchantCashback";
import { Transaction } from "../lib/types";

describe("Feature 39: Merchant Intelligence & Loyalty Cashback Scanner", () => {
  it("recognizes known merchants like Swiggy and Amazon and calculates potential rewards", () => {
    const dummyTransactions: Transaction[] = [
      {
        id: "tx-1",
        accountId: "a1",
        amount: 3000,
        type: "expense",
        category: "Food",
        merchant: "Swiggy Bangalore",
        date: "2026-10-15T12:00:00Z",
        source: "manual",
      },
      {
        id: "tx-2",
        accountId: "a1",
        amount: 2000,
        type: "expense",
        category: "Food",
        merchant: "Swiggy Instamart",
        date: "2026-10-18T12:00:00Z",
        source: "manual",
      },
      {
        id: "tx-3",
        accountId: "a1",
        amount: 10000,
        type: "expense",
        category: "Shopping",
        merchant: "Amazon India Order",
        date: "2026-10-20T12:00:00Z",
        source: "manual",
      },
      {
        id: "tx-4",
        accountId: "a1",
        amount: 50000,
        type: "income",
        category: "Salary",
        date: "2026-10-01T12:00:00Z",
        source: "manual",
      },
    ];

    const report = analyzeMerchantCashback(dummyTransactions);

    // Total Swiggy spend: 5000 @ 10% = ₹500
    // Total Amazon spend: 10000 @ 5% = ₹500
    // Total Analyzed Spend: 15,000
    // Total Potential Cashback: 1,000
    expect(report.totalAnalyzedSpend).toBe(15000);
    expect(report.totalPotentialCashback).toBe(1000);
    expect(report.topMerchants.length).toBe(2);

    const swiggySummary = report.topMerchants.find((m) => m.merchantKey === "swiggy");
    expect(swiggySummary?.totalSpent).toBe(5000);
    expect(swiggySummary?.potentialCashback).toBe(500);
    expect(swiggySummary?.bestCardName).toBe("HDFC Swiggy Card");
  });

  it("handles empty or non-matching transaction lists gracefully", () => {
    const emptyReport = analyzeMerchantCashback([]);
    expect(emptyReport.totalAnalyzedSpend).toBe(0);
    expect(emptyReport.totalPotentialCashback).toBe(0);
    expect(emptyReport.topMerchants).toEqual([]);
    expect(emptyReport.optimizationTip).toContain("cashback credit cards");
  });
});
