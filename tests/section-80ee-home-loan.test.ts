import { calculateSection80eeDeduction, SECTION_80EE_MAX_DEDUCTION_INR } from '../lib/section80eeHomeLoan';

describe('calculateSection80eeDeduction (Feature 127)', () => {
  it('allows full ₹50,000 Section 80EE deduction when interest exceeds ₹2,00,000 Sec 24(b) limit', () => {
    const report = calculateSection80eeDeduction({
      actualAnnualInterestPaidInr: 260000,
      loanSanctionAmountInr: 2800000,
      propertyValueInr: 4200000,
      ownsAnyOtherResidentialHouse: false,
      taxSlabRatePct: 30,
    });

    expect(report.isEligible).toBe(true);
    expect(report.section24bInterestDeductionInr).toBe(200000);
    expect(report.eligible80eeDeductionInr).toBe(SECTION_80EE_MAX_DEDUCTION_INR);
    expect(report.totalHomeLoanInterestShieldInr).toBe(250000);
    expect(report.annualTaxSavedInr).toBe(Math.round(250000 * 0.312));
  });

  it('rejects eligibility if loan amount exceeds ₹35 Lakhs', () => {
    const report = calculateSection80eeDeduction({
      actualAnnualInterestPaidInr: 220000,
      loanSanctionAmountInr: 3800000,
      propertyValueInr: 4500000,
      ownsAnyOtherResidentialHouse: false,
    });

    expect(report.isEligible).toBe(false);
    expect(report.eligible80eeDeductionInr).toBe(0);
    expect(report.disqualificationReason).toContain('exceeds the Section 80EE statutory cap of ₹35,00,000');
  });
});

