import { calculateSgbBudget2024TaxStatus } from "../lib/sgbBudget2024HarmonizedTaxRules";

describe("Feature 364: Sovereign Gold Bond (SGB) Secondary Market Capital Loss & Budget 2024 Harmonization", () => {
  it("confirms 100% tax exemption under Section 47(viic) for direct RBI redemption", () => {
    const res = calculateSgbBudget2024TaxStatus({
      purchasePricePerGram: 3119,
      saleOrRedemptionPricePerGram: 7500,
      totalGramsSold: 100,
      holdingPeriodMonths: 60, // 5 years
      redemptionChannel: "DIRECT_RBI_REDEMPTION_WINDOW",
      taxpayerSlabRatePercent: 30,
    });

    expect(res.is100PercentExemptUnderSection47viic).toBe(true);
    expect(res.taxPayable).toBe(0);
    expect(res.netGainOrLoss).toBe(438100);
  });

  it("applies Budget 2024 12.5% LTCG rate for exchange sale held > 12 months", () => {
    const res = calculateSgbBudget2024TaxStatus({
      purchasePricePerGram: 5000,
      saleOrRedemptionPricePerGram: 7000,
      totalGramsSold: 100,
      holdingPeriodMonths: 18, // > 12 months
      redemptionChannel: "SECONDARY_STOCK_EXCHANGE_SALE",
      taxpayerSlabRatePercent: 30,
    });

    expect(res.is100PercentExemptUnderSection47viic).toBe(false);
    expect(res.isLongTermAsset).toBe(true);
    expect(res.statutoryTaxRatePercent).toBe(12.5);
    expect(res.taxPayable).toBe(25000); // 12.5% of 2 Lakh gain
  });

  it("computes secondary market capital loss and sets off against other LTCG under Section 70", () => {
    const res = calculateSgbBudget2024TaxStatus({
      purchasePricePerGram: 6000,
      saleOrRedemptionPricePerGram: 5200, // Loss of ₹800/gram
      totalGramsSold: 100,
      holdingPeriodMonths: 15,
      redemptionChannel: "SECONDARY_STOCK_EXCHANGE_SALE",
      otherLtcgGainsAvailableForSetoff: 200000,
      taxpayerSlabRatePercent: 30,
    });

    expect(res.isLoss).toBe(true);
    expect(res.capitalLossAvailableForSetoff).toBe(80000);
    expect(res.otherLtcgAbsorbedByLoss).toBe(80000);
    expect(res.taxSavedViaLossSetoff).toBe(10000); // 12.5% of 80k
    expect(res.taxPayable).toBe(0);
  });
});
