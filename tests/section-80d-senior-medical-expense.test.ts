import { calculateSeniorMedicalExpenseDeduction } from '../lib/section80dSeniorMedicalExpense';

describe('Feature 249: Section 80D Senior Medical Expense ₹50k Deduction', () => {
  it('should approve ₹50k deduction for self and ₹50k for parents without insurance', () => {
    const res = calculateSeniorMedicalExpenseDeduction({
      isSelfOrSpouseSeniorCitizen: true,
      hasHealthInsuranceForSelfOrSpouse: false,
      medicalExpensesSelfOrSpouseNonCash: 60000,

      areParentsSeniorCitizens: true,
      hasHealthInsuranceForParents: false,
      medicalExpensesParentsNonCash: 45000,

      taxRegime: 'OLD_TAX_REGIME',
      taxpayerSlabRatePercent: 30,
    });

    expect(res.isEligibleUnderRegime).toBe(true);
    expect(res.selfSpouseApprovedDeduction).toBe(50000); // Capped at 50k
    expect(res.parentsApprovedDeduction).toBe(45000);
    expect(res.totalSection80dMedicalDeduction).toBe(95000);
    expect(res.maxCombinedDeductionPossible).toBe(100000);
    expect(res.statutoryInsuranceConflictDetected).toBe(false);
    expect(res.taxSavedEstimate).toBe(Math.round(95000 * 0.312));
  });

  it('should disallow medical expense deduction if health insurance is already present for that senior', () => {
    const res = calculateSeniorMedicalExpenseDeduction({
      isSelfOrSpouseSeniorCitizen: true,
      hasHealthInsuranceForSelfOrSpouse: true, // Has insurance!
      medicalExpensesSelfOrSpouseNonCash: 40000,

      areParentsSeniorCitizens: false,
      hasHealthInsuranceForParents: false,
      medicalExpensesParentsNonCash: 0,

      taxRegime: 'OLD_TAX_REGIME',
    });

    expect(res.selfSpouseApprovedDeduction).toBe(0);
    expect(res.statutoryInsuranceConflictDetected).toBe(true);
  });
});

