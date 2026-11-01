import { calculateSgrbSecondaryYield } from '../lib/sgbSecondaryYieldGreenium';

describe('Sovereign Green Bonds Secondary Yield & Greenium Engine', () => {
  it('calculates dirty price, semi-annual coupons, and greenium spread vs vanilla G-Secs', () => {
    const report = calculateSgrbSecondaryYield({
      targetFaceValueInr: 500000,
      couponRatePct: 7.23,
      prevailingMarketCleanPricePct: 100.25,
      daysSinceLastCouponPayment: 60,
      comparableVanillaGsecYieldPct: 7.28,
    });

    expect(report.cleanPricePayableInr).toBe(501250);
    expect(report.accruedCouponInterestInr).toBeGreaterThan(5000);
    expect(report.dirtyPricePayableInr).toBe(report.cleanPricePayableInr + report.accruedCouponInterestInr);
    expect(report.semiAnnualCouponPaymentInr).toBe(18075); // 5L * 7.23% / 2
    expect(report.greeniumSpreadBps).toBeGreaterThanOrEqual(5);
    expect(report.sovereignSecurityRating).toContain('Sovereign Guarantee');
  });
});
