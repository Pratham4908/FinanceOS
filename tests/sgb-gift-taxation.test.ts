import { evaluateSgbGiftTaxation } from "../lib/sgbGiftTaxation";

describe("SGB Gift & Transfer Tax Shield (Feature 200)", () => {
  it("should exempt gift to spouse completely under Section 56(2)(x) regardless of amount", () => {
    const res = evaluateSgbGiftTaxation({
      unitsGrams: 100,
      originalPurchasePricePerGram: 3146,
      currentFairMarketPricePerGram: 7600,
      recipientRelationship: "SPOUSE",
      isOccasionOfMarriage: false,
    });
    expect(res.isGiftTaxExemptInHandsOfRecipient).toBe(true);
    expect(res.isTransferTaxExemptForDonor).toBe(true);
    expect(res.taxableGiftAmountRecipient).toBe(0);
    expect(res.costOfAcquisitionSteppedOverToRecipient).toBe(314600);
  });

  it("should exempt gift on marriage occasion even if gifted by friend / non-relative", () => {
    const res = evaluateSgbGiftTaxation({
      unitsGrams: 20,
      originalPurchasePricePerGram: 4500,
      currentFairMarketPricePerGram: 7500, // FMV = 1,50,000 (> 50k)
      recipientRelationship: "FRIEND_OR_NON_RELATIVE",
      isOccasionOfMarriage: true,
    });
    expect(res.isGiftTaxExemptInHandsOfRecipient).toBe(true);
    expect(res.taxableGiftAmountRecipient).toBe(0);
  });

  it("should tax entire value if gifted to non-relative exceeding ₹50,000 without marriage occasion", () => {
    const res = evaluateSgbGiftTaxation({
      unitsGrams: 15,
      originalPurchasePricePerGram: 4000,
      currentFairMarketPricePerGram: 7000, // FMV = 105,000
      recipientRelationship: "FRIEND_OR_NON_RELATIVE",
      isOccasionOfMarriage: false,
    });
    expect(res.isGiftTaxExemptInHandsOfRecipient).toBe(false);
    expect(res.taxableGiftAmountRecipient).toBe(105000);
  });

  it("should exempt non-relative gift if total FMV is within ₹50,000", () => {
    const res = evaluateSgbGiftTaxation({
      unitsGrams: 5,
      originalPurchasePricePerGram: 4000,
      currentFairMarketPricePerGram: 7000, // FMV = 35,000 (<= 50,000)
      recipientRelationship: "FRIEND_OR_NON_RELATIVE",
      isOccasionOfMarriage: false,
    });
    expect(res.isGiftTaxExemptInHandsOfRecipient).toBe(true);
    expect(res.taxableGiftAmountRecipient).toBe(0);
  });
});
