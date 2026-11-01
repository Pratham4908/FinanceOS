import { evaluateSection194pExemption, SECTION_194P_MIN_AGE } from '../lib/seniorCitizen194p';

describe('evaluateSection194pExemption (Feature 152)', () => {
  it('awards complete ITR exemption to a 78-year-old pensioner with interest from the same bank', () => {
    const report = evaluateSection194pExemption({
      ageYears: 78,
      isResidentOfIndia: true,
      annualPensionIncomeInr: 600000,
      annualBankInterestIncomeInr: 120000,
      hasOtherIncomeSources: false,
      hasDifferentBankInterest: false,
      eligibleDeductions80cTo80uInr: 50000,
    });

    expect(report.isEligibleFor194pItrExemption).toBe(true);
    expect(report.standardDeductionInr).toBe(50000);
    expect(report.section80TtbDeductionInr).toBe(50000);
    expect(report.form12BbaDeclarationRequired).toBe(true);
    expect(report.complianceVerdict).toContain('100% EXEMPT FROM FILING ITR');
  });

  it('rejects senior citizen aged 72 (below 75 threshold)', () => {
    const report = evaluateSection194pExemption({
      ageYears: 72,
      isResidentOfIndia: true,
      annualPensionIncomeInr: 500000,
      annualBankInterestIncomeInr: 50000,
      hasOtherIncomeSources: false,
      hasDifferentBankInterest: false,
    });

    expect(report.isEligibleFor194pItrExemption).toBe(false);
    expect(report.disqualificationReason).toContain('requires minimum 75 years of age');
  });

  it('rejects if taxpayer has rental or business income outside pension/interest', () => {
    const report = evaluateSection194pExemption({
      ageYears: 80,
      isResidentOfIndia: true,
      annualPensionIncomeInr: 600000,
      annualBankInterestIncomeInr: 50000,
      hasOtherIncomeSources: true, // Rental income present
      hasDifferentBankInterest: false,
    });

    expect(report.isEligibleFor194pItrExemption).toBe(false);
    expect(report.disqualificationReason).toContain('Has outside income');
  });
});
