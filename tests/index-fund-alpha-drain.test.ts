import { calculateAlphaDrain, SPIVA_LARGE_CAP_UNDERPERFORMANCE_PCT } from '../lib/indexFundAlphaDrain';

describe('calculateAlphaDrain (Feature 134)', () => {
  it('correctly models 20-year ₹20,000 monthly SIP alpha drain', () => {
    const report = calculateAlphaDrain({
      monthlySipAmountInr: 20000,
      horizonYears: 20,
      benchmarkGrossReturnPct: 12.0,
      indexFundExpenseRatioPct: 0.15,
      activeLargeCapExpenseRatioPct: 1.75,
    });

    expect(report.totalInvestedCapitalInr).toBe(4800000); // 20k * 240
    expect(report.indexFundMaturityInr).toBeGreaterThan(18000000); // > 1.8 Crore
    expect(report.activeFundMaturityInr).toBeLessThan(report.indexFundMaturityInr);
    expect(report.wealthLostToExpenseDrainInr).toBeGreaterThan(3000000); // > ₹30 Lakhs lost to fees!
    expect(report.percentageWealthErodedPct).toBeGreaterThan(15);
    expect(report.activeUnderperformanceHistoricalPct).toBe(SPIVA_LARGE_CAP_UNDERPERFORMANCE_PCT);
  });
});

