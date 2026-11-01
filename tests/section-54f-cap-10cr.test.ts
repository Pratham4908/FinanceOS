import { calculateSection54fExemption, SEC_54F_STATUTORY_MAX_CAP_INR } from '../lib/section54fCap10Cr';

describe('Section 54F Finance Act 2023 ₹10 Crore Cap Engine', () => {
  it('applies statutory ₹10 Crore capping on ultra-luxury property reinvestment', () => {
    const report = calculateSection54fExemption({
      netSaleConsiderationInr: 150000000, // ₹15 Crore
      capitalGainsEarnedInr: 90000000, // ₹9 Crore
      costOfNewResidentialHouseInr: 140000000, // ₹14 Crore (exceeds ₹10 Cr cap)
      ownsMoreThanOneHouseOnSaleDate: false,
    });

    expect(report.statutoryCapApplied).toBe(true);
    expect(report.costOfNewHouseCappedAt10CrInr).toBe(SEC_54F_STATUTORY_MAX_CAP_INR); // 10 Cr
    // Exemption = 9 Cr * (10 Cr / 15 Cr) = 6 Cr
    expect(report.calculatedSection54fExemptionInr).toBe(60000000);
    expect(report.taxableCapitalGainsInr).toBe(30000000); // 9 Cr - 6 Cr = 3 Cr
    expect(report.taxPayableInr).toBe(Math.round(30000000 * 0.125 * 1.04));
  });

  it('exempts 100% of capital gains when entire net consideration is reinvested within ₹10 Cr limit', () => {
    const report = calculateSection54fExemption({
      netSaleConsiderationInr: 50000000, // ₹5 Cr
      capitalGainsEarnedInr: 30000000, // ₹3 Cr
      costOfNewResidentialHouseInr: 50000000, // ₹5 Cr
      ownsMoreThanOneHouseOnSaleDate: false,
    });

    expect(report.statutoryCapApplied).toBe(false);
    expect(report.calculatedSection54fExemptionInr).toBe(30000000);
    expect(report.taxableCapitalGainsInr).toBe(0);
    expect(report.taxPayableInr).toBe(0);
  });
});
