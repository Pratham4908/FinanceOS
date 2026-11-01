import { compareKvpVsPotd, KVP_DOUBLING_MONTHS, KVP_LOCK_IN_MONTHS } from '../lib/kvpVsPotdComparator';

describe('compareKvpVsPotd (Feature 136)', () => {
  it('correctly compares ₹5,00,000 in KVP (2x in 115 months) vs POTD quarterly compounding', () => {
    const report = compareKvpVsPotd({
      investmentAmountInr: 500000,
      kvpInterestRatePct: 7.5,
      potd5YearRatePct: 7.5,
      taxSlabRatePct: 30,
    });

    expect(report.principalInr).toBe(500000);
    expect(report.kvpMaturityInr).toBe(1000000); // 2x doubling
    expect(report.kvpDoublingMonths).toBe(KVP_DOUBLING_MONTHS);
    expect(report.kvpLockInMonths).toBe(KVP_LOCK_IN_MONTHS);
    expect(report.potd5YearMaturityInr).toBeGreaterThan(700000);
    // POTD compounded quarterly over ~9.58 years generates slightly higher maturity due to quarterly vs annual compounding
    expect(report.potd10YearReinvestedMaturityInr).toBeGreaterThan(1000000);
    expect(report.section80cEligibleScheme).toBe('POTD_ONLY');
    expect(report.potdSection80cTaxSavedInr).toBe(Math.round(150000 * 0.312));
    expect(report.sovereignSafetyRating).toContain('100% Central Government Sovereign Guarantee');
  });
});

