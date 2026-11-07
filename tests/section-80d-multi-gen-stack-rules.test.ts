import { calculateMultiGen80dStack } from '../lib/section80dMultiGenStackRules';

describe('Feature 269: Section 80D Multi-Generational Health Insurance Stack', () => {
  it('maximizes total ₹1,00,000 deduction when self and parents are senior citizens', () => {
    const res = calculateMultiGen80dStack({
      isSelfOrSpouseSeniorCitizen: true,
      selfSpouseChildrenHealthInsurancePremium: 48000,
      selfPreventiveCheckupExpense: 3000,
      areParentsSeniorCitizens: true,
      parentsHealthInsurancePremium: 52000,
      parentsPreventiveCheckupExpense: 2000,
      taxRegime: 'OLD_TAX_REGIME',
    });

    expect(res.isEligibleUnderRegime).toBe(true);
    expect(res.familyCategoryStatutoryCap).toBe(50000);
    expect(res.parentsCategoryStatutoryCap).toBe(50000);
    expect(res.preventiveCheckupAllowedCombined).toBe(5000);
    expect(res.familyApprovedDeduction).toBe(50000);
    expect(res.parentsApprovedDeduction).toBe(50000);
    expect(res.totalSection80dDeduction).toBe(100000);
  });

  it('enforces ₹25,000 cap for non-senior family category and rejects in New Regime', () => {
    const resNonSenior = calculateMultiGen80dStack({
      isSelfOrSpouseSeniorCitizen: false,
      selfSpouseChildrenHealthInsurancePremium: 35000,
      selfPreventiveCheckupExpense: 5000,
      areParentsSeniorCitizens: true,
      parentsHealthInsurancePremium: 40000,
      parentsPreventiveCheckupExpense: 0,
      taxRegime: 'OLD_TAX_REGIME',
    });

    expect(resNonSenior.familyCategoryStatutoryCap).toBe(25000);
    expect(resNonSenior.familyApprovedDeduction).toBe(25000);
    expect(resNonSenior.parentsApprovedDeduction).toBe(40000);
    expect(resNonSenior.totalSection80dDeduction).toBe(65000);

    const resNew = calculateMultiGen80dStack({
      isSelfOrSpouseSeniorCitizen: false,
      selfSpouseChildrenHealthInsurancePremium: 25000,
      selfPreventiveCheckupExpense: 0,
      areParentsSeniorCitizens: false,
      parentsHealthInsurancePremium: 25000,
      parentsPreventiveCheckupExpense: 0,
      taxRegime: 'NEW_TAX_REGIME',
    });
    expect(resNew.isEligibleUnderRegime).toBe(false);
    expect(resNew.totalSection80dDeduction).toBe(0);
  });
});

