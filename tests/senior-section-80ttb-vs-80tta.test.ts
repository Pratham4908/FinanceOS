import { evaluateInterestDeduction80ttbVs80tta } from '../lib/seniorSection80ttbVs80tta';

describe('Feature 228: Senior Section 80TTB vs Non-Senior 80TTA Matrix', () => {
  it('should grant Section 80TTB ₹50k deduction across savings and FDs for seniors', () => {
    const res = evaluateInterestDeduction80ttbVs80tta({
      individualAgeYears: 65,
      savingsBankAccountInterest: 12000,
      fixedDepositInterest: 45000,
      recurringDepositInterest: 5000,
      postOfficeSchemeInterest: 0,
      taxRegime: 'OLD_TAX_REGIME',
    });

    expect(res.isSeniorCitizen).toBe(true);
    expect(res.applicableSection).toBe('SECTION_80TTB');
    expect(res.statutoryMaxLimit).toBe(50000);
    expect(res.approvedDeductionAmount).toBe(50000);
    expect(res.taxableInterestRemaining).toBe(12000); // 62,000 total - 50,000 approved
  });

  it('should restrict Section 80TTA to ₹10k and exclude FDs for non-seniors', () => {
    const res = evaluateInterestDeduction80ttbVs80tta({
      individualAgeYears: 35,
      savingsBankAccountInterest: 15000,
      fixedDepositInterest: 60000,
      recurringDepositInterest: 0,
      postOfficeSchemeInterest: 0,
      taxRegime: 'OLD_TAX_REGIME',
    });

    expect(res.isSeniorCitizen).toBe(false);
    expect(res.applicableSection).toBe('SECTION_80TTA');
    expect(res.statutoryMaxLimit).toBe(10000);
    expect(res.approvedDeductionAmount).toBe(10000); // Max 10k on savings, 0 on FDs
    expect(res.taxableInterestRemaining).toBe(65000); // 75,000 total - 10,000 approved
  });

  it('should bar both 80TTA and 80TTB under New Tax Regime', () => {
    const res = evaluateInterestDeduction80ttbVs80tta({
      individualAgeYears: 68,
      savingsBankAccountInterest: 20000,
      fixedDepositInterest: 40000,
      recurringDepositInterest: 0,
      postOfficeSchemeInterest: 0,
      taxRegime: 'NEW_TAX_REGIME',
    });

    expect(res.isEligibleForDeduction).toBe(false);
    expect(res.applicableSection).toBe('NONE');
    expect(res.approvedDeductionAmount).toBe(0);
    expect(res.taxableInterestRemaining).toBe(60000);
  });
});

