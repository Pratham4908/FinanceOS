import { calculateHumanLifeValue } from "../lib/insuranceHlv";

describe("Feature 52: Insurance Human Life Value (HLV) & Term Cover Gap Sentinel", () => {
  it("calculates realistic HLV coverage for a 28-year-old earning 15 LPA with home loan", () => {
    const profile = {
      currentAge: 28,
      annualIncome: 1500000, // 15 LPA
      personalExpensePct: 25,
      totalOutstandingLiabilities: 3500000, // 35L home loan
      futureLifeGoalsAmount: 2000000, // 20L child education
      currentLiquidAssets: 1000000, // 10L savings + MF
      existingLifeCover: 5000000, // 50L corporate cover
    };

    const report = calculateHumanLifeValue(profile);

    // Over 32 years, income replacement + liabilities should require > ₹2 Crore cover
    expect(report.grossCoverageRequired).toBeGreaterThan(20000000); // > 2 Cr
    expect(report.insuranceGap).toBeGreaterThan(15000000); // Gap > 1.5 Cr
    expect(report.isAdequatelyCovered).toBe(false);
    expect(report.estimatedAnnualTermPremium).toBeGreaterThan(15000);
    expect(report.protectionAdvice).toContain("Crore");
  });

  it("identifies fully covered individual with adequate cover", () => {
    const coveredProfile = {
      currentAge: 35,
      annualIncome: 1000000,
      totalOutstandingLiabilities: 0,
      currentLiquidAssets: 5000000,
      existingLifeCover: 30000000, // 3 Cr term plan
    };

    const report = calculateHumanLifeValue(coveredProfile);
    expect(report.isAdequatelyCovered).toBe(true);
    expect(report.insuranceGap).toBe(0);
  });
});

