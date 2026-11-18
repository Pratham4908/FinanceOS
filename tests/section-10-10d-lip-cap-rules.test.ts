import {
  calculateSection10_10dExemption,
  LIP_PREMIUM_CAP_ANNUAL,
} from "../lib/section10_10dLipCapRules";

describe("Feature 351: Section 10(10D) Life Insurance ₹5 Lakh Premium Cap (Rule 8AD)", () => {
  it("exempts 100% of death claim proceeds irrespective of premium size", () => {
    const res = calculateSection10_10dExemption({
      policies: [
        {
          policyNumber: "POL-DEATH-001",
          issueDateIsOnOrAfterApril1_2023: true,
          annualPremium: 1200000, // 12 Lakhs annual premium
          tenureYears: 5,
          expectedMaturityPayout: 15000000, // 1.5 Cr sum assured
          isDeathClaim: true,
        },
      ],
      taxpayerMarginalTaxRatePercent: 30,
    });

    expect(res.totalExemptMaturityProceeds).toBe(15000000);
    expect(res.totalTaxLiabilityOnMaturity).toBe(0);
    expect(res.evaluatedPolicies[0].is100PercentExempt).toBe(true);
  });

  it("applies Rule 8AD to exempt combination under ₹5 Lakhs and tax remainder", () => {
    const res = calculateSection10_10dExemption({
      policies: [
        {
          policyNumber: "POL-A",
          issueDateIsOnOrAfterApril1_2023: true,
          annualPremium: 300000, // 3 Lakhs
          tenureYears: 10,
          expectedMaturityPayout: 5000000,
          isDeathClaim: false,
        },
        {
          policyNumber: "POL-B",
          issueDateIsOnOrAfterApril1_2023: true,
          annualPremium: 200000, // 2 Lakhs (Total A+B = 5 Lakhs exact)
          tenureYears: 10,
          expectedMaturityPayout: 3500000,
          isDeathClaim: false,
        },
        {
          policyNumber: "POL-C",
          issueDateIsOnOrAfterApril1_2023: true,
          annualPremium: 250000, // 2.5 Lakhs (Breaches 5 Lakhs cap)
          tenureYears: 10,
          expectedMaturityPayout: 4000000, // Total premiums paid = 25 Lakhs, Profit = 15 Lakhs
          isDeathClaim: false,
        },
      ],
      taxpayerMarginalTaxRatePercent: 30,
    });

    expect(res.isAggregatePremiumOver5Lakhs).toBe(true);
    expect(res.totalExemptMaturityProceeds).toBe(8500000); // 50L + 35L
    expect(res.totalTaxableMaturityProceeds).toBe(4000000);
    expect(res.netTaxableIncomeUnderOtherSources).toBe(1500000); // 40L - 25L
    expect(res.totalTaxLiabilityOnMaturity).toBe(450000); // 30% of 15L
  });
});
