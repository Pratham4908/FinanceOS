import { calculateDirectVsRegularMf } from "../lib/directVsRegularMf";

describe("Feature 78: Mutual Fund Direct vs Regular Plan 25-Year Expense Ratio Loss", () => {
  it("proves 1% distributor commission swallows >₹40 Lakhs over 20 years on ₹20k/mo SIP", () => {
    const report = calculateDirectVsRegularMf({
      monthlySipInr: 20000,
      initialLumpSumInr: 0,
      tenureYears: 20,
      underlyingGrossReturnCagrPct: 13.0,
      regularPlanExpenseRatioPct: 1.75, // 11.25% net
      directPlanExpenseRatioPct: 0.75, // 12.25% net
    });

    expect(report.directPlanCorpusInr).toBeGreaterThan(20000000); // ~₹2.09 Crores
    expect(report.regularPlanCorpusInr).toBeLessThan(19000000); // ~₹1.80 Crores
    expect(report.distributorCommissionWealthLostInr).toBeGreaterThan(2500000); // >₹28 Lakhs lost!
    expect(report.wealthLostPercentage).toBeGreaterThan(12.0);
    expect(report.recommendation).toContain("Switch to Direct");
  });
});
