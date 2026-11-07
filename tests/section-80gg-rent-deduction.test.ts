import { calculateSection80ggRentDeduction } from '../lib/section80ggRentDeduction';

describe('Feature 261: Section 80GG Rent Deduction Rules', () => {
  it('calculates least of 3 limits for eligible non-HRA assessee in Old Regime', () => {
    const res = calculateSection80ggRentDeduction({
      annualRentPaid: 180000, // ₹15,000/mo
      adjustedTotalIncome: 800000, // 10% = 80,000; Rent - 10% = 100,000; 25% = 200,000; Cap = 60,000
      receivesHouseRentAllowanceHra: false,
      ownsResidentialHouseAtWorkplaceOrClaimSelfOccupied: false,
      taxRegime: 'OLD_TAX_REGIME',
    });

    expect(res.isEligibleUnderSection80gg).toBe(true);
    expect(res.statutoryMaxCapLimit).toBe(60000);
    expect(res.twentyFivePercentIncomeLimit).toBe(200000);
    expect(res.rentMinusTenPercentIncomeLimit).toBe(100000);
    expect(res.approvedSection80ggDeduction).toBe(60000);
    expect(res.requiresForm10baFiling).toBe(true);
  });

  it('rejects deduction under New Tax Regime or if assessee receives HRA', () => {
    const resNew = calculateSection80ggRentDeduction({
      annualRentPaid: 240000,
      adjustedTotalIncome: 1000000,
      receivesHouseRentAllowanceHra: false,
      ownsResidentialHouseAtWorkplaceOrClaimSelfOccupied: false,
      taxRegime: 'NEW_TAX_REGIME',
    });
    expect(resNew.isEligibleUnderSection80gg).toBe(false);

    const resHra = calculateSection80ggRentDeduction({
      annualRentPaid: 240000,
      adjustedTotalIncome: 1000000,
      receivesHouseRentAllowanceHra: true,
      ownsResidentialHouseAtWorkplaceOrClaimSelfOccupied: false,
      taxRegime: 'OLD_TAX_REGIME',
    });
    expect(resHra.isEligibleUnderSection80gg).toBe(false);
  });
});

