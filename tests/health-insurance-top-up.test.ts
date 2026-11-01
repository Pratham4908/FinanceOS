import { calculateSuperTopUpOptimization } from "../lib/healthInsuranceTopUp";

describe("Feature 56: Health Insurance Super Top-Up & Deductible Optimization Engine", () => {
  it("calculates ₹1 Crore protection with ₹5L Base + ₹95L Super Top-Up saving over 50%", () => {
    const report = calculateSuperTopUpOptimization({
      baseCoverInr: 500000,
      targetTotalCoverInr: 10000000, // 1 Crore
      deductibleInr: 500000,
      isSelfSeniorCitizen: false,
      areParentsCovered: true,
      areParentsSeniorCitizens: true,
      preventiveCheckupClaimed: true,
    });

    expect(report.targetCoverInr).toBe(10000000);
    expect(report.baseOnlyOption.annualPremiumInr).toBeGreaterThan(60000);
    expect(report.optimizedSuperTopUpOption.totalAnnualPremiumInr).toBeLessThan(25000);
    expect(report.savingsPercentage).toBeGreaterThan(50);
    expect(report.annualSavingsInr).toBeGreaterThan(40000);
    expect(report.tenYearCumulativeSavingsCompounded).toBeGreaterThan(600000);

    // Section 80D: Self ₹25k + Senior Parents ₹50k = ₹75,000 limit
    expect(report.section80D.total80dLimit).toBe(75000);
    expect(report.section80D.taxShieldAmount30Pct).toBeGreaterThan(0);
  });

  it("calculates senior citizen self cover up to ₹50,000 limit under Section 80D", () => {
    const report = calculateSuperTopUpOptimization({
      baseCoverInr: 1000000,
      targetTotalCoverInr: 5000000,
      deductibleInr: 1000000,
      isSelfSeniorCitizen: true,
      areParentsCovered: false,
      areParentsSeniorCitizens: false,
      preventiveCheckupClaimed: false,
    });

    expect(report.section80D.selfFamilyDeductionLimit).toBe(50000);
    expect(report.section80D.total80dLimit).toBe(50000);
  });
});

