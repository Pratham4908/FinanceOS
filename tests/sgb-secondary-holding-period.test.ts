import { calculateSgbSecondaryGains } from "../lib/sgbSecondaryHoldingPeriod";

describe("SGB Secondary Market 1-Year Holding Period Realignment (Feature 218)", () => {
  it("should classify SGB held for 14 months as LTCG and apply 12.5% tax rate post Budget 2024", () => {
    // 50g purchased at 5,000, sold at 7,500. Gain = 50 * 2,500 = 125,000
    // 12.5% of 125,000 = 15,625
    const res = calculateSgbSecondaryGains({
      purchasePricePerGram: 5000,
      salePricePerGram: 7500,
      unitsGrams: 50,
      holdingPeriodMonths: 14,
      investorTaxSlabRatePercent: 30,
    });
    expect(res.holdingClassification).toBe("LONG_TERM_CAPITAL_GAIN_LTCG");
    expect(res.statutoryThresholdMonths).toBe(12);
    expect(res.grossCapitalGains).toBe(125000);
    expect(res.applicableTaxRatePercent).toBe(12.5);
    expect(res.taxPayableAmount).toBe(15625);
    expect(res.netPostTaxGain).toBe(109375);
    expect(res.isIndexationAllowed).toBe(false);
  });

  it("should classify SGB held for 8 months as STCG and apply slab rate (31.2%)", () => {
    const res = calculateSgbSecondaryGains({
      purchasePricePerGram: 6000,
      salePricePerGram: 7500,
      unitsGrams: 20,
      holdingPeriodMonths: 8,
      investorTaxSlabRatePercent: 30,
    });
    expect(res.holdingClassification).toBe("SHORT_TERM_CAPITAL_GAIN_STCG");
    expect(res.grossCapitalGains).toBe(30000);
    expect(res.applicableTaxRatePercent).toBe(31.2);
    expect(res.taxPayableAmount).toBe(9360);
  });
});

