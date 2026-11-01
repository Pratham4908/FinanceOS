import { calculateSgbAccruedInterest } from '../lib/sgbAccruedInterest';

describe('calculateSgbAccruedInterest (Feature 138)', () => {
  it('correctly calculates accrued coupon and dirty settlement price for 50 grams of SGB', () => {
    const report = calculateSgbAccruedInterest({
      numberOfUnitsGrams: 50,
      cleanQuotedPricePerGramInr: 7200,
      originalIssuePricePerGramInr: 5000,
      daysElapsedSinceLastCoupon: 90,
      annualCouponRatePct: 2.50,
      investorTaxSlabPct: 30,
    });

    expect(report.numberOfUnitsGrams).toBe(50);
    expect(report.cleanTotalPriceInr).toBe(360000); // 50 * 7,200
    // 5000 * 0.025 * 90 / 365 = 30.82 per gram
    expect(report.accruedInterestPerGramInr).toBeCloseTo(30.82, 1);
    expect(report.totalAccruedInterestInr).toBeGreaterThan(1500);
    expect(report.dirtyTotalPriceInr).toBe(report.cleanTotalPriceInr + report.totalAccruedInterestInr);
    expect(report.couponTaxPayableInr).toBeGreaterThan(0);
    expect(report.taxTreatmentAdvisory).toContain('Settlement is on Dirty Price');
  });
});

