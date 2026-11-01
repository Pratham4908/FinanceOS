import { calculateSection54ecBonds } from "../lib/section54ecBonds";

describe("Section 54EC Capital Gains Bonds vs Equity Opportunity Cost", () => {
  it("evaluates maximum ₹50 Lakhs bond investment within 6 months", () => {
    const report = calculateSection54ecBonds({
      realEstateLtcgInr: 6000000,
      bondInvestmentAmountInr: 5000000,
      monthsSincePropertySale: 3,
      taxSlabRatePct: 30,
    });

    expect(report.isEligibleWithin6Months).toBe(true);
    expect(report.eligibleBondInvestmentInr).toBe(5000000);
    expect(report.immediateTaxSavedAt12_5PctInr).toBe(625000); // 12.5% of 50L
    expect(report.totalFiveYearBondInterestInr).toBe(5000000 * 0.0525 * 5); // ₹13,12,500
    expect(report.alternativeMfAfterTaxWealthInr).toBeGreaterThan(report.totalBondMaturityPlusInterestInr);
  });

  it("disallows Section 54EC exemption if window exceeds 6 months", () => {
    const report = calculateSection54ecBonds({
      realEstateLtcgInr: 5000000,
      bondInvestmentAmountInr: 5000000,
      monthsSincePropertySale: 7,
    });

    expect(report.isEligibleWithin6Months).toBe(false);
    expect(report.eligibleBondInvestmentInr).toBe(0);
    expect(report.immediateTaxSavedAt12_5PctInr).toBe(0);
  });
});

