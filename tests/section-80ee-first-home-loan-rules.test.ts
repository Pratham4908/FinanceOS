import { calculateSection80eeDeduction } from '../lib/section80eeFirstHomeLoanRules';

describe('Feature 280: Section 80EE First-Time Home Buyer Loan Deduction Rules', () => {
  it('approves ₹50,000 additional deduction for qualifying FY 2016-17 loans in Old Regime', () => {
    const res = calculateSection80eeDeduction({
      loanSanctionDate: '2016-08-15',
      loanAmountSanctioned: 2800000,
      propertyValueOfResidentialHouse: 4200000,
      ownedAnyHouseOnSanctionDate: false,
      annualInterestPaidInFy: 250000,
      claimedUnderSection24bAlready: 200000, // Remaining = 50,000
      taxRegime: 'OLD_TAX_REGIME',
      taxpayerSlabRatePercent: 30,
    });

    expect(res.isEligibleUnderSection80ee).toBe(true);
    expect(res.approvedSection80eeDeduction).toBe(50000);
    expect(res.taxSavedEstimate).toBe(15600); // 50,000 * 31.2%
    expect(res.ineligibilityReason).toBeNull();
  });

  it('rejects deduction if loan exceeds ₹35L or property exceeds ₹50L', () => {
    const resHighLoan = calculateSection80eeDeduction({
      loanSanctionDate: '2016-09-01',
      loanAmountSanctioned: 4000000, // > 35L
      propertyValueOfResidentialHouse: 4500000,
      ownedAnyHouseOnSanctionDate: false,
      annualInterestPaidInFy: 250000,
      claimedUnderSection24bAlready: 200000,
      taxRegime: 'OLD_TAX_REGIME',
    });

    expect(resHighLoan.isEligibleUnderSection80ee).toBe(false);
    expect(resHighLoan.ineligibilityReason).toContain('exceeds the statutory limit');
  });
});
