import { calculateUnlistedSharesTax, UNLISTED_LTCG_HOLDING_MONTHS } from '../lib/unlistedSharesTaxation';

describe('calculateUnlistedSharesTax (Feature 128)', () => {
  it('applies 12.5% (+ 4% cess = 13%) LTCG for unlisted shares held >= 24 months', () => {
    const report = calculateUnlistedSharesTax({
      numberOfShares: 1000,
      purchasePricePerShareInr: 250,
      salePricePerShareInr: 750,
      holdingPeriodMonths: 28,
    });

    expect(report.isLongTermCapitalGain).toBe(true);
    expect(report.totalPurchaseCostInr).toBe(250000);
    expect(report.totalSaleProceedsInr).toBe(750000);
    expect(report.grossCapitalGainInr).toBe(500000);
    expect(report.applicableTaxRatePct).toBe(13.0); // 12.5% * 1.04
    expect(report.estimatedTaxPayableInr).toBe(65000); // 500,000 * 0.13
    expect(report.netPostTaxProfitInr).toBe(435000);
  });

  it('treats holding under 24 months as STCG taxed at slab rates', () => {
    const report = calculateUnlistedSharesTax({
      numberOfShares: 500,
      purchasePricePerShareInr: 100,
      salePricePerShareInr: 200,
      holdingPeriodMonths: 18,
      taxSlabRatePct: 30,
    });

    expect(report.isLongTermCapitalGain).toBe(false);
    expect(report.applicableTaxRatePct).toBe(31.2); // 30% + 4% cess
  });

  it('computes Rule 11UA Fair Market Value (FMV) per share when balance sheet data is provided', () => {
    const report = calculateUnlistedSharesTax({
      numberOfShares: 100,
      purchasePricePerShareInr: 100,
      salePricePerShareInr: 200,
      holdingPeriodMonths: 30,
      bookValueOfAssetsInr: 10000000,
      liabilitiesInr: 4000000,
      paidUpEquitySharesCount: 50000,
    });

    // Net worth = 6,000,000 / 50,000 = ₹120 / share
    expect(report.rule11UaFairMarketValuePerShareInr).toBe(120);
  });
});

