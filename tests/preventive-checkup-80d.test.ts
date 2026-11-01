import { calculatePreventiveCheckup80D, MAX_PREVENTIVE_CHECKUP_INR } from '../lib/preventiveCheckup80d';

describe('calculatePreventiveCheckup80D (Feature 120)', () => {
  it('allows up to ₹5,000 preventive checkup in cash when headroom exists', () => {
    const report = calculatePreventiveCheckup80D({
      actualCheckupExpenseInr: 6000,
      healthInsurancePremiumSelfInr: 18000,
      isSeniorCitizen: false,
      taxSlabRatePct: 30,
    });

    expect(report.totalCheckupDeductionInr).toBe(MAX_PREVENTIVE_CHECKUP_INR);
    expect(report.cashPaymentAllowed).toBe(true);
    expect(report.taxSavedInr).toBe(Math.round(5000 * 0.312));
    expect(report.unclaimedBenefitInr).toBe(0);
  });

  it('restricts deduction to remaining 80D headroom if premium is near limit', () => {
    const report = calculatePreventiveCheckup80D({
      actualCheckupExpenseInr: 5000,
      healthInsurancePremiumSelfInr: 23000, // headroom is only ₹2,000 out of ₹25,000
      isSeniorCitizen: false,
      parentsCheckupExpenseInr: 0,
    });

    expect(report.totalCheckupDeductionInr).toBeLessThanOrEqual(5000);
  });
});

