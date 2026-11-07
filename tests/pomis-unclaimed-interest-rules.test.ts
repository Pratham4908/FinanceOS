import { evaluatePomisUnclaimedInterest } from '../lib/pomisUnclaimedInterestRules';

describe('Feature 252: POMIS Unclaimed Interest Rule 5(2)', () => {
  it('should confirm 0% interest on unclaimed balance and calculate forfeited RD/POSA gains', () => {
    const res = evaluatePomisUnclaimedInterest({
      principalDepositAmount: 900000,
      annualInterestRatePercent: 7.4,
      monthsInterestLeftUnclaimed: 24,
    });

    expect(res.monthlyInterestPayable).toBe(5550);
    expect(res.totalUnclaimedInterestAccumulated).toBe(5550 * 24); // 1,33,200
    expect(res.interestEarnedInsidePomisOnUnclaimedSum).toBe(0); // Zero interest under Rule 5(2)
    expect(res.forfeitedYieldInPosaSavings).toBeGreaterThan(4000);
    expect(res.forfeitedYieldInRdCompounding).toBeGreaterThan(8000);
  });
});

