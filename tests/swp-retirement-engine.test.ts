import { calculateSwpRetirementPlan } from "../lib/swpRetirementEngine";

describe("Mutual Fund SWP vs Fixed Deposit Retirement Engine", () => {
  it("projects 15-year sustainable SWP with massive tax savings over FD", () => {
    const report = calculateSwpRetirementPlan({
      initialCorpusInr: 10000000, // 1 Crore
      monthlyWithdrawalInr: 60000, // ₹7.2 Lakhs / yr (6% withdrawal rate)
      expectedAnnualReturnPct: 10.0,
      tenureYears: 15,
      taxSlabRatePct: 30,
    });

    expect(report.isCorpusSustainable).toBe(true);
    expect(report.finalRemainingCorpusInr).toBeGreaterThan(10000000); // 10% growth exceeds 6% withdrawal!
    expect(report.totalWithdrawnInr).toBe(10800000); // ₹1.08 Crore withdrawn!
    expect(report.netTaxSavedViaSwpInr).toBeGreaterThan(1500000); // Saves > ₹15 Lakhs in taxes vs FD
  });

  it("handles fast depletion scenario gracefully", () => {
    const report = calculateSwpRetirementPlan({
      initialCorpusInr: 2000000, // 20 Lakhs
      monthlyWithdrawalInr: 50000, // 6 Lakhs / yr (30% withdrawal rate)
      expectedAnnualReturnPct: 8.0,
      tenureYears: 10,
    });

    expect(report.finalRemainingCorpusInr).toBe(0);
    expect(report.isCorpusSustainable).toBe(false);
  });
});

