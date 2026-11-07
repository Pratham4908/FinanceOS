import { evaluateSsyDefaultRevival } from '../lib/ssyDefaultRevivalRules';

describe('Feature 242: SSY Default Account Revival & ₹50 Penalty Rule', () => {
  it('should calculate revival cost with ₹50 penalty and ₹250 arrears per defaulted year', () => {
    const res = evaluateSsyDefaultRevival({
      currentAccountBalance: 150000,
      yearsOfDefaultCount: 3,
      yearsCompletedSinceAccountOpening: 6,
      proposedCurrentYearDepositAmount: 5000,
      applicableInterestRatePercent: 8.2,
    });

    expect(res.isRevivalPermitted).toBe(true);
    expect(res.statutoryPenaltyPerDefaultYear).toBe(50);
    expect(res.minimumArrearsDepositPerYear).toBe(250);
    expect(res.totalPenaltyPayable).toBe(150); // 3 * 50 = 150
    expect(res.totalArrearsPrincipalPayable).toBe(750); // 3 * 250 = 750
    expect(res.totalAmountRequiredToReviveAccount).toBe(150 + 750 + 5000); // 5,900
    expect(res.accountStatusPostPayment).toBe('REGULARIZED_ACTIVE');
  });

  it('should disallow revival after 15 years from account opening', () => {
    const res = evaluateSsyDefaultRevival({
      currentAccountBalance: 200000,
      yearsOfDefaultCount: 2,
      yearsCompletedSinceAccountOpening: 16,
      proposedCurrentYearDepositAmount: 1000,
    });

    expect(res.isRevivalPermitted).toBe(false);
    expect(res.statutoryFifteenYearWindowSatisfied).toBe(false);
    expect(res.accountStatusPostPayment).toBe('DEFAULT_IRREGULAR');
  });
});

