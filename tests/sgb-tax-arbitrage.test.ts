import { calculateSgbTaxArbitrage } from "../lib/sgbTaxArbitrage";

describe("SGB Capital Gains Tax Arbitrage (RBI vs Secondary Market)", () => {
  it("yields ₹0 tax liability for RBI redemption under Section 47(viic)", () => {
    const report = calculateSgbTaxArbitrage({
      holdingMethod: "rbi_primary_or_premature_redemption",
      purchasePricePerGramInr: 3500,
      salePricePerGramInr: 7800,
      quantityGrams: 50,
    });

    expect(report.grossCapitalGainsInr).toBe(215000); // 50 * (7800 - 3500)
    expect(report.isCompletelyTaxFree).toBe(true);
    expect(report.taxPayableInr).toBe(0);
    expect(report.applicableTaxRatePct).toBe(0);
  });

  it("applies 12.5% LTCG on secondary market exchange sale held > 12 months", () => {
    const report = calculateSgbTaxArbitrage({
      holdingMethod: "secondary_exchange_sale_over_12m",
      purchasePricePerGramInr: 5000,
      salePricePerGramInr: 7500,
      quantityGrams: 100, // Gains = 250,000
    });

    expect(report.grossCapitalGainsInr).toBe(250000);
    expect(report.isCompletelyTaxFree).toBe(false);
    expect(report.applicableTaxRatePct).toBe(12.5);
    expect(report.taxPayableInr).toBe(31250); // 12.5% of 2.5L
  });
});

