import { calculateSection194pStatus } from '../lib/section194pSuperSeniorItrExemptionRules';

describe('Feature 340: Section 194-P Super Senior Citizen ITR Exemption Engine', () => {
  it('grants complete ITR filing exemption under Section 139 for 78-year-old with pension and bank interest', () => {
    const res = calculateSection194pStatus({
      ageYears: 78,
      isResident: true,
      hasPensionIncome: true,
      pensionAmount: 600000,
      interestIncomeFromSameBank: 80000,
      hasOtherIncomeHeads: false,
      hasSubmittedForm12Bba: true,
      chapter6aDeductionsClaimed: 130000, // 80C + 80TTB
    });

    expect(res.isExemptFromFilingItr).toBe(true);
    expect(res.grossPensionAndInterest).toBe(680000);
    expect(res.standardDeductionPension).toBe(50000);
    expect(res.chapter6aDeductionsAllowed).toBe(130000);
    // 680k - 50k - 130k = 500,000 net income -> tax ₹0 due to ₹5L super senior slab & 87A rebate
    expect(res.netTaxableIncomeComputedByBank).toBe(500000);
    expect(res.taxPayableAfter87aRebate).toBe(0);
    expect(res.tdsDeductibleByBank).toBe(0);
  });

  it('rejects exemption if senior citizen is below 75 years old', () => {
    const res = calculateSection194pStatus({
      ageYears: 72, // Below 75
      isResident: true,
      hasPensionIncome: true,
      pensionAmount: 500000,
      interestIncomeFromSameBank: 50000,
      hasOtherIncomeHeads: false,
      hasSubmittedForm12Bba: true,
      chapter6aDeductionsClaimed: 50000,
    });

    expect(res.isExemptFromFilingItr).toBe(false);
    expect(res.disqualificationReason).toContain('requires resident individuals age 75 or above');
  });

  it('disqualifies senior citizen who has outside income heads (e.g. rental income or other banks)', () => {
    const res = calculateSection194pStatus({
      ageYears: 80,
      isResident: true,
      hasPensionIncome: true,
      pensionAmount: 700000,
      interestIncomeFromSameBank: 100000,
      hasOtherIncomeHeads: true, // Rental or other bank income
      hasSubmittedForm12Bba: true,
      chapter6aDeductionsClaimed: 100000,
    });

    expect(res.isExemptFromFilingItr).toBe(false);
    expect(res.disqualificationReason).toContain('has other income sources');
  });

  it('rejects claim if Form 12BBA declaration is missing', () => {
    const res = calculateSection194pStatus({
      ageYears: 76,
      isResident: true,
      hasPensionIncome: true,
      pensionAmount: 400000,
      interestIncomeFromSameBank: 20000,
      hasOtherIncomeHeads: false,
      hasSubmittedForm12Bba: false, // Missing Form 12BBA
      chapter6aDeductionsClaimed: 0,
    });

    expect(res.isExemptFromFilingItr).toBe(false);
    expect(res.disqualificationReason).toContain('Form 12BBA declaration has not been submitted');
  });
});
