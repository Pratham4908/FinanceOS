import { evaluateSsyHigherEducationWithdrawal } from '../lib/ssyHigherEducationWithdrawalRules';

describe('Feature 258: SSY Higher Education 50% Premature Withdrawal Rules', () => {
  it('approves withdrawal up to lesser of 50% preceding FY balance or actual fee for eligible age/class 10', () => {
    const res = evaluateSsyHigherEducationWithdrawal({
      girlChildAge: 18,
      hasPassedClass10: true,
      balanceAtEndOfPrecedingFy: 1000000,
      actualCollegeAdmissionFeeRequired: 400000,
      hasConfirmedAdmissionOfferOrFeeSlip: true,
      withdrawalMode: 'LUMP_SUM',
    });

    expect(res.isEligibleForWithdrawal).toBe(true);
    expect(res.statutoryMax50PercentCap).toBe(500000);
    expect(res.actualPermissibleWithdrawal).toBe(400000);
    expect(res.payoutSchedule.length).toBe(1);
    expect(res.payoutSchedule[0].installmentAmount).toBe(400000);
  });

  it('rejects withdrawal if under 18 and not passed class 10', () => {
    const res = evaluateSsyHigherEducationWithdrawal({
      girlChildAge: 16,
      hasPassedClass10: false,
      balanceAtEndOfPrecedingFy: 1000000,
      actualCollegeAdmissionFeeRequired: 300000,
      hasConfirmedAdmissionOfferOrFeeSlip: true,
      withdrawalMode: 'FIVE_ANNUAL_INSTALLMENTS',
    });

    expect(res.isEligibleForWithdrawal).toBe(false);
    expect(res.actualPermissibleWithdrawal).toBe(0);
  });
});

