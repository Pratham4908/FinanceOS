import { calculateSovereignGreenBond, DEFAULT_GREENIUM_BPS } from '../lib/sovereignGreenBonds';

describe('calculateSovereignGreenBond (Feature 131)', () => {
  it('correctly calculates 10Y Sovereign Green Bond coupon and semi-annual payments', () => {
    const report = calculateSovereignGreenBond({
      investmentAmountInr: 1000000,
      tenorYears: 10,
      conventionalGsecYieldPct: 7.18,
      greeniumBasisPoints: 4,
      taxSlabRatePct: 30,
    });

    expect(report.investmentAmountInr).toBe(1000000);
    expect(report.sgrbCouponRatePct).toBe(7.14); // 7.18 - 0.04
    expect(report.annualCouponPayoutInr).toBe(71400);
    expect(report.semiAnnualPayoutInr).toBe(35700);
    expect(report.greeniumSpreadBps).toBe(DEFAULT_GREENIUM_BPS);
    expect(report.eligibleGreenSectors).toContain('Solar & Wind Renewable Energy');
    expect(report.sovereignEsgSafety).toContain('Direct Central Government Sovereign Credit');
  });
});

