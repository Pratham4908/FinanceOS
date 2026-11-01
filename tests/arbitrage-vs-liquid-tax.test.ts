import { calculateArbitrageVsLiquidTax } from '../lib/arbitrageVsLiquidTax';

describe('Arbitrage vs Liquid Mutual Funds Post-Budget 2024 Engine', () => {
  it('demonstrates post-tax alpha spread of arbitrage funds over liquid debt funds', () => {
    const report = calculateArbitrageVsLiquidTax({
      investmentAmountInr: 2000000, // ₹20 Lakhs
      holdingPeriodMonths: 14, // > 12 months (LTCG)
      arbitrageFundGrossAnnualYieldPct: 7.2,
      liquidFundGrossAnnualYieldPct: 6.85,
      investorTaxSlabPct: 30,
    });

    expect(report.isLongTermHolding).toBe(true);
    expect(report.arbitrageFundEffectiveAnnualYieldPct).toBeGreaterThan(report.liquidFundEffectiveAnnualYieldPct);
    expect(report.postTaxYieldSpreadBps).toBeGreaterThan(100); // Expect > 100 bps alpha
    expect(report.netPostTaxAlphaInr).toBeGreaterThan(25000);
    expect(report.liquidFundTaxDragInr).toBeGreaterThan(report.arbitrageFundTaxDragInr);
  });
});
