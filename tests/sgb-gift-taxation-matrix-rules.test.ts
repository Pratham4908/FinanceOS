import {
  evaluateSgbGiftTaxation,
  SEC_56_GIFT_EXEMPTION_THRESHOLD,
} from "../lib/sgbGiftTaxationMatrixRules";

describe("Feature 313: Sovereign Gold Bond (SGB) Gift to Relatives vs Non-Relatives Rules", () => {
  it("should exempt gift to relative completely and preserve Section 47(viic) tax-free redemption", () => {
    const res = evaluateSgbGiftTaxation({
      quantityGrams: 50,
      currentFairMarketPricePerGram: 7500, // Total = ₹3,75,000
      donorOriginalPurchasePricePerGram: 4500,
      isRecipientRelativeUnderSec56: true, // Relative
      holdsGiftUntilRbiRedemption: true,
    });

    expect(res.totalGiftFairMarketValue).toBe(375000);
    expect(res.isTaxableAtGiftStage).toBe(false);
    expect(res.taxableGiftIncomeUnder56_2_x).toBe(0);
    expect(res.isEligibleForSec47viicRedemptionExemption).toBe(true);
    expect(res.deemedCostOfAcquisitionPerGram).toBe(4500);
    expect(res.giftTaxSummary).toContain("Section 56(2)(x) Proviso");
  });

  it("should tax entire FMV under Section 56(2)(x) when gifted to non-relative exceeding ₹50k", () => {
    const res = evaluateSgbGiftTaxation({
      quantityGrams: 20,
      currentFairMarketPricePerGram: 7500, // Total = ₹1,50,000 (> ₹50k)
      donorOriginalPurchasePricePerGram: 4500,
      isRecipientRelativeUnderSec56: false, // Non-relative
      holdsGiftUntilRbiRedemption: true,
    });

    expect(res.isTaxableAtGiftStage).toBe(true);
    expect(res.taxableGiftIncomeUnder56_2_x).toBe(150000);
    expect(res.giftTaxSummary).toContain("Taxable under Section 56(2)(x)");
  });

  it("should exempt gift to non-relative if total FMV is <= ₹50,000", () => {
    const res = evaluateSgbGiftTaxation({
      quantityGrams: 5,
      currentFairMarketPricePerGram: 7500, // Total = ₹37,500 (<= ₹50k)
      donorOriginalPurchasePricePerGram: 4500,
      isRecipientRelativeUnderSec56: false,
      holdsGiftUntilRbiRedemption: true,
    });

    expect(res.isTaxableAtGiftStage).toBe(false);
    expect(res.taxableGiftIncomeUnder56_2_x).toBe(0);
  });
});

