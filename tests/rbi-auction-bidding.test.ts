import { calculateRbiAuctionBidding, RBI_MIN_BID_INR, RBI_MAX_RETAIL_BID_INR } from '../lib/rbiAuctionBidding';

describe('calculateRbiAuctionBidding (Feature 154)', () => {
  it('correctly prices 364-day Treasury Bill auction allotment for ₹5,00,000 face value', () => {
    const report = calculateRbiAuctionBidding({
      targetFaceValueInr: 500000,
      securityType: 'T_BILL_364_DAYS',
      indicativeCutoffYieldPct: 6.85,
      bankAlternativeFdRatePct: 6.50,
    });

    expect(report.targetFaceValueInr).toBe(500000);
    expect(report.durationDays).toBe(364);
    expect(report.discountedPricePayableInr).toBeLessThan(500000);
    expect(report.discountedPricePayableInr).toBeGreaterThan(465000);
    expect(report.totalYieldGainInr).toBeGreaterThan(30000);
    expect(report.bankFdYieldSpreadBps).toBe(35); // 6.85 - 6.50 = 35 bps
    expect(report.retailQuotaReservedPct).toBe(5.0);
    expect(report.safetyGuarantee).toContain('100% Sovereign Guarantee');
  });

  it('rounds face value to multiples of ₹10,000', () => {
    const report = calculateRbiAuctionBidding({
      targetFaceValueInr: 54321,
    });
    expect(report.targetFaceValueInr).toBe(50000);
  });
});
