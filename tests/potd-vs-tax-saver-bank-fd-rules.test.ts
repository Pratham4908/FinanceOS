import {
  calculatePotdVsBankFdComparison,
  SECTION_80C_MAX,
} from "../lib/potdVsTaxSaverBankFdRules";

describe("Feature 360: Post Office 5-Year Time Deposit (POTD) vs Bank Tax Saver FD", () => {
  it("confirms 7.5% POTD yields higher return than 6.8% Bank FD on ₹1.5L 80C investment", () => {
    const res = calculatePotdVsBankFdComparison({
      depositPrincipal: 150000,
      potdAnnualRatePercent: 7.5,
      bankFdAnnualRatePercent: 6.8,
      taxpayerAge: 45,
      taxpayerMarginalTaxRatePercent: 30,
    });

    expect(res.eligible80cDeduction).toBe(150000);
    expect(res.taxSavedUnder80C).toBe(45000);
    expect(res.potdTotalGainAdvantageOverBankFd).toBeGreaterThan(0);
    expect(res.potdIs100PercentSovereignBacked).toBe(true);
    expect(res.bankFdDicgcRiskExposureAbove5Lakhs).toBe(0);
  });

  it("activates Section 80TTB ₹50,000 deduction for senior citizens", () => {
    const res = calculatePotdVsBankFdComparison({
      depositPrincipal: 500000,
      potdAnnualRatePercent: 7.5,
      bankFdAnnualRatePercent: 6.8,
      taxpayerAge: 65, // Senior citizen
      taxpayerMarginalTaxRatePercent: 30,
    });

    expect(res.isSeniorCitizenEligibleFor80Ttb).toBe(true);
    expect(res.section80TtbDeductionAllowed).toBeGreaterThan(35000);
  });
});
