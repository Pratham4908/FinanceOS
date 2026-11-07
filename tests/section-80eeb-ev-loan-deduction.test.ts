import { calculateSection80eebEvDeduction } from '../lib/section80eebEvLoanDeduction';

describe('Feature 233: Section 80EEB EV Loan Interest Deduction', () => {
  it('should approve deduction up to ₹1.5 Lakhs for loan sanctioned within 2019-2023 window', () => {
    const res = calculateSection80eebEvDeduction({
      loanSanctionDateIso: '2022-08-15',
      isElectricVehicle: true,
      isIndividualBorrower: true,
      isClaimedAsBusinessExpenseUnderSec36Or37: false,
      annualInterestPaidInFy: 180000,
      taxRegime: 'OLD_TAX_REGIME',
      taxpayerSlabRatePercent: 30,
    });

    expect(res.isEligibleForDeduction).toBe(true);
    expect(res.loanSanctionWindowSatisfied).toBe(true);
    expect(res.approvedDeductionAmount).toBe(150000);
    expect(res.unutilizedInterestCarriedOver).toBe(30000);
    expect(res.taxSavedEstimate).toBe(Math.round(150000 * 0.312));
  });

  it('should reject loans sanctioned after 31st March 2023', () => {
    const res = calculateSection80eebEvDeduction({
      loanSanctionDateIso: '2023-04-10', // Post sunset date
      isElectricVehicle: true,
      isIndividualBorrower: true,
      isClaimedAsBusinessExpenseUnderSec36Or37: false,
      annualInterestPaidInFy: 90000,
      taxRegime: 'OLD_TAX_REGIME',
    });

    expect(res.isEligibleForDeduction).toBe(false);
    expect(res.loanSanctionWindowSatisfied).toBe(false);
    expect(res.approvedDeductionAmount).toBe(0);
  });

  it('should bar dual claim if interest already claimed as business expense', () => {
    const res = calculateSection80eebEvDeduction({
      loanSanctionDateIso: '2021-12-01',
      isElectricVehicle: true,
      isIndividualBorrower: true,
      isClaimedAsBusinessExpenseUnderSec36Or37: true, // Double dip!
      annualInterestPaidInFy: 120000,
      taxRegime: 'OLD_TAX_REGIME',
    });

    expect(res.isEligibleForDeduction).toBe(false);
    expect(res.approvedDeductionAmount).toBe(0);
  });
});

