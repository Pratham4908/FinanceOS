import { evaluateSsyNriBanClosure } from '../lib/ssyNriBanClosureRules';

describe('Feature 272: SSY NRI Change of Status Ban & Closure Rules', () => {
  it('triggers deemed closure from date of NRI acquisition and refunds post-status deposits with 0 interest', () => {
    const res = evaluateSsyNriBanClosure({
      accountBalanceAtDateOfStatusChange: 500000,
      ssyInterestRatePercent: 8.2,
      dateOfAccountOpening: '2020-01-01',
      dateOfNriStatusAcquisition: '2024-05-01',
      dateOfNoticeToBank: '2024-05-20', // Within 30 days
      subsequentDepositsMadeAfterNriDate: 50000,
    });

    expect(res.isDeemedPrematurelyClosed).toBe(true);
    expect(res.isNoticeWithinStatutoryOneMonthWindow).toBe(true);
    expect(res.statutoryClosureDate).toBe('2024-05-01');
    expect(res.invalidPostStatusDepositsToRefundWithoutInterest).toBe(50000);
    expect(res.netPayableToGuardianOrGirlChild).toBeGreaterThan(550000);
  });

  it('detects delayed notice and enforces interest forfeiture', () => {
    const res = evaluateSsyNriBanClosure({
      accountBalanceAtDateOfStatusChange: 1000000,
      ssyInterestRatePercent: 8.2,
      dateOfAccountOpening: '2020-01-01',
      dateOfNriStatusAcquisition: '2024-01-01',
      dateOfNoticeToBank: '2024-06-01', // 5 months late!
      subsequentDepositsMadeAfterNriDate: 0,
    });

    expect(res.isNoticeWithinStatutoryOneMonthWindow).toBe(false);
    expect(res.postStatusInterestPenaltyForfeiture).toBeGreaterThan(10000);
  });
});

