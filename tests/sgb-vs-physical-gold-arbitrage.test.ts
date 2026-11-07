import { calculateSgbVsPhysicalGoldArbitrage } from '../lib/sgbVsPhysicalGoldArbitrage';

describe('Feature 240: SGB Secondary Market vs Physical Gold Tax Arbitrage', () => {
  it('should demonstrate SGB superiority over physical gold across 24-month horizon', () => {
    const res = calculateSgbVsPhysicalGoldArbitrage({
      goldInvestmentAmount: 500000,
      holdingPeriodMonths: 24,
      expectedGoldAnnualAppreciationPercent: 10,
      physicalGoldMakingChargesPercent: 4,
      investorIncomeTaxSlabPercent: 30,
    });

    expect(res.sgbIsLongTerm).toBe(true); // > 12 months for listed SGBs
    expect(res.physicalIsLongTerm).toBe(false); // <= 24 months for physical gold
    expect(res.sgbGstPaid).toBe(0);
    expect(res.physicalGstPaid).toBeGreaterThan(13000); // 3% GST
    expect(res.sgbGrossCouponsEarned).toBe(25000); // 5L * 2.5% * 2 yrs = 25,000
    expect(res.netSgbWealthSurplusAmount).toBeGreaterThan(60000); // Substantial outperformance
    expect(res.sgbAlphaReturnPercent).toBeGreaterThan(10);
  });
});

