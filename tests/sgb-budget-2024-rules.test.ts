import { calculateSgbBudget2024Tax } from '../lib/sgbBudget2024Rules';

describe('SGB Budget 2024 Rules Engine', () => {
  it('confirms 100% tax exemption under Section 47(viic) on RBI direct redemption', () => {
    const report = calculateSgbBudget2024Tax({
      goldGramsHolding: 100,
      purchasePricePerGramInr: 4500,
      marketSalePricePerGramInr: 7200,
      holdingPeriodMonths: 60,
      exitRoute: 'RBI_SOVEREIGN_MATURITY_REDEMPTION',
      investorTaxSlabPct: 30,
    });

    expect(report.totalPurchaseCostInr).toBe(450000);
    expect(report.grossRedemptionProceedsInr).toBe(720000);
    expect(report.grossCapitalGainsInr).toBe(270000);
    expect(report.applicableTaxRatePct).toBe(0);
    expect(report.capitalGainsTaxPayableInr).toBe(0);
    expect(report.taxSavedByHoldingTillRbiRedemptionInr).toBeGreaterThan(0);
    expect(report.statutoryExemptionSection).toContain('Section 47(viic)');
  });

  it('calculates 12.5% LTCG on secondary market exchange sale held > 12 months', () => {
    const report = calculateSgbBudget2024Tax({
      goldGramsHolding: 50,
      purchasePricePerGramInr: 5000,
      marketSalePricePerGramInr: 7000,
      holdingPeriodMonths: 24,
      exitRoute: 'SECONDARY_MARKET_SALE',
      investorTaxSlabPct: 30,
    });

    expect(report.isLongTermCapitalAsset).toBe(true);
    expect(report.applicableTaxRatePct).toBe(12.5);
    // Gains = 50 * 2000 = 100,000. Tax = 100,000 * 0.125 * 1.04 = 13,000
    expect(report.capitalGainsTaxPayableInr).toBe(13000);
    expect(report.netPostTaxRealizationInr).toBe(350000 - 13000);
  });
});
