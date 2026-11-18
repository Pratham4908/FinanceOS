import { calculateSgbInheritanceTaxStatus } from '../lib/sgbInheritanceTransmissionRules';

describe('Feature 344: Sovereign Gold Bond (SGB) Inheritance & Transmission Exemption Engine', () => {
  it('preserves 100% Section 47(viic) capital gains tax exemption when nominee redeems with RBI', () => {
    // Original issue price: ₹3,119/g, Redemption price: ₹7,500/g for 100 grams
    // Deceased held for 4 years, Nominee held for 2 years (total 6 years)
    // Gain = (7500 - 3119) * 100 = ₹438,100
    // Tax = ₹0 under 47(viic)
    const res = calculateSgbInheritanceTaxStatus({
      originalIssuePricePerGram: 3119,
      currentMarketOrRedemptionPricePerGram: 7500,
      totalGramsTransmitted: 100,
      yearsHeldByDeceasedInvestor: 4,
      yearsHeldByNominee: 2,
      exitRoute: 'RBI_FINAL_MATURITY_OR_BUYBACK_WINDOW',
      nomineeTaxSlabRate: 0.3,
    });

    expect(res.totalHoldingTenureYears).toBe(6);
    expect(res.isLongTermAsset).toBe(true);
    expect(res.grossCapitalGain).toBe(438100);
    expect(res.exemptCapitalGainUnderSection47viic).toBe(438100);
    expect(res.taxableCapitalGain).toBe(0);
    expect(res.capitalGainsTaxPayable).toBe(0);
    expect(res.effectiveTaxRatePercent).toBe(0);
  });

  it('taxes gains at 12.5% LTCG when nominee sells transmitted SGB on secondary stock exchange', () => {
    const res = calculateSgbInheritanceTaxStatus({
      originalIssuePricePerGram: 3119,
      currentMarketOrRedemptionPricePerGram: 7200,
      totalGramsTransmitted: 50,
      yearsHeldByDeceasedInvestor: 3,
      yearsHeldByNominee: 1,
      exitRoute: 'SECONDARY_STOCK_EXCHANGE_SALE',
      nomineeTaxSlabRate: 0.3,
    });

    const gain = (7200 - 3119) * 50; // 204,050
    expect(res.grossCapitalGain).toBe(gain);
    expect(res.exemptCapitalGainUnderSection47viic).toBe(0);
    expect(res.taxableCapitalGain).toBe(gain);
    expect(res.effectiveTaxRatePercent).toBe(12.5);
    expect(res.capitalGainsTaxPayable).toBe(Math.round(gain * 0.125 * 1.04));
  });

  it('tacks holding period of deceased investor to satisfy long-term tenure', () => {
    // Deceased held for 10 months, Nominee held for 4 months (total 14 months > 12 months)
    const res = calculateSgbInheritanceTaxStatus({
      originalIssuePricePerGram: 5000,
      currentMarketOrRedemptionPricePerGram: 6000,
      totalGramsTransmitted: 20,
      yearsHeldByDeceasedInvestor: 0.83,
      yearsHeldByNominee: 0.35,
      exitRoute: 'SECONDARY_STOCK_EXCHANGE_SALE',
      nomineeTaxSlabRate: 0.3,
    });

    expect(res.isLongTermAsset).toBe(true);
  });
});
