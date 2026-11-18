import { calculateNpsSection80ccdOptimization } from "../lib/npsSection80ccdOptimizerRules";

describe("Feature 347: Section 80C vs 80CCD(1B) vs 80CCD(2) NPS Deductions Optimizer", () => {
  it("carves out ₹50,000 for 80CCD(1B) and allocates balance to 80CCD(1) in Old Regime", () => {
    const res = calculateNpsSection80ccdOptimization({
      employmentType: "SALARIED_PRIVATE",
      taxRegime: "OLD_REGIME",
      basicSalaryPlusDa: 1200000,
      grossTotalIncome: 1800000,
      existingOther80cInvestments: 100000, // ₹50k headroom left under ₹1.5L cap
      employeeNpsContribution: 90000,
      employerNpsContribution: 120000, // 10% of 12L
      marginalTaxBracketPercent: 30,
    });

    expect(res.section80ccd1bAllowed).toBe(50000);
    expect(res.section80ccd1Allowed).toBe(40000); // 90k - 50k = 40k <= 50k headroom
    expect(res.section80ccd2Allowed).toBe(120000);
    expect(res.totalNpsDeductionsClaimed).toBe(210000);
    expect(res.annualTaxSaved).toBe(63000);
  });

  it("applies Budget 2024 14% private employer cap under New Tax Regime", () => {
    const res = calculateNpsSection80ccdOptimization({
      employmentType: "SALARIED_PRIVATE",
      taxRegime: "NEW_REGIME_115BAC",
      basicSalaryPlusDa: 2000000,
      grossTotalIncome: 2500000,
      existingOther80cInvestments: 150000,
      employeeNpsContribution: 50000,
      employerNpsContribution: 280000, // Exactly 14% of 20L
      marginalTaxBracketPercent: 30,
    });

    expect(res.section80ccd1Allowed).toBe(0);
    expect(res.section80ccd1bAllowed).toBe(0);
    expect(res.section80ccd2Allowed).toBe(280000); // 14% allowed in New Regime!
    expect(res.isPrivate14PercentNewRegimeApplicable).toBe(true);
    expect(res.employerContributionCapPercent).toBe(14);
  });
});
