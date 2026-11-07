import { calculateSgbSecondaryDiscountArbitrage } from "../lib/sgbSecondaryDiscountArbitrageEngine";

describe("Feature 293: SGB Secondary Market Discount & Section 47(viic) Engine", () => {
  it("should calculate discount percentage and Section 47(viic) tax exemption upon RBI redemption", () => {
    const res = calculateSgbSecondaryDiscountArbitrage({
      currentSpotGoldPricePerGram: 7500,
      sgbSecondaryMarketPricePerGram: 7125, // 5% discount
      remainingTenureYears: 3,
      expectedAnnualGoldAppreciationPercent: 8,
      heldUntilRbiRedemption: true,
    });

    expect(res.discountPerGram).toBe(375);
    expect(res.discountPercentage).toBe(5);
    expect(res.isRedemptionTaxExemptUnder47viic).toBe(true);
    expect(res.taxImplicationSummary).toContain("Section 47(viic)");
    expect(res.annualizedIrrPercent).toBeGreaterThan(10); // 8% gold + 2.5% coupon + discount
  });

  it("should warn about Section 112 LTCG tax when selling on secondary market instead of RBI redemption", () => {
    const res = calculateSgbSecondaryDiscountArbitrage({
      currentSpotGoldPricePerGram: 7500,
      sgbSecondaryMarketPricePerGram: 7200,
      remainingTenureYears: 2,
      heldUntilRbiRedemption: false, // Selling on secondary market
    });

    expect(res.isRedemptionTaxExemptUnder47viic).toBe(false);
    expect(res.taxImplicationSummary).toContain("Section 112 LTCG @ 12.5%");
  });
});

