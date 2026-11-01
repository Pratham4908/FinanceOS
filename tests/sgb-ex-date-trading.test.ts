import { calculateSgbExDateTrading } from '../lib/sgbExDateTrading';

describe('SGB Accrued Interest & Ex-Date Trading Engine', () => {
  it('calculates accrued interest and dirty price for cum-interest purchase', () => {
    const report = calculateSgbExDateTrading({
      trancheIssueFaceValueInr: 5000,
      marketCleanPriceInr: 7200,
      daysElapsedSinceLastCoupon: 91, // Halfway through 6-month cycle
      numberOfGrams: 100,
      isPurchasedCumInterest: true,
    });

    expect(report.accruedInterestPerGramInr).toBeGreaterThan(30);
    expect(report.dirtyPricePerGramInr).toBeGreaterThan(7230);
    expect(report.upcomingSemiAnnualCouponPerGramInr).toBe(63); // 1.25% of 5000 = 62.5 -> 63
    expect(report.eligibleForUpcomingCouponPayout).toBe(true);
    expect(report.tradingGuidance).toContain('CUM-INTEREST');
  });

  it('marks ex-interest trading with zero upcoming coupon entitlement', () => {
    const report = calculateSgbExDateTrading({
      trancheIssueFaceValueInr: 5000,
      marketCleanPriceInr: 7100,
      daysElapsedSinceLastCoupon: 5,
      numberOfGrams: 50,
      isPurchasedCumInterest: false,
    });

    expect(report.eligibleForUpcomingCouponPayout).toBe(false);
    expect(report.tradingGuidance).toContain('EX-INTEREST');
  });
});
