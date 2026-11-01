import { calculateSovereignStrips } from '../lib/sovereignStripsCalculator';

describe('calculateSovereignStrips (Feature 123)', () => {
  it('correctly prices zero-coupon STRIPS with zero reinvestment risk', () => {
    const report = calculateSovereignStrips({
      targetFaceValueInr: 1000000, // ₹10 Lakhs maturity
      tenorYears: 10,
      ytmAnnualPct: 7.0,
      taxSlabRatePct: 30,
    });

    expect(report.targetFaceValueInr).toBe(1000000);
    // 1,000,000 / (1.07)^10 ~= 508,349
    expect(report.discountedPurchasePriceInr).toBeCloseTo(508349, -2);
    expect(report.reinvestmentRisk).toBe('ZERO');
    expect(report.effectiveAnnualizedYieldPct).toBe(7.0);
    expect(report.sovereignSecurity).toContain('ZERO credit and reinvestment risk');
  });
});

