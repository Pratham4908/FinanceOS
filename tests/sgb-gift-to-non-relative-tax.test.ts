import { evaluateSgbGiftTaxation } from '../lib/sgbGiftToNonRelativeTax';

describe('Feature 251: SGB Gift to Non-Relative ₹50k Tax Trigger', () => {
  it('should tax the entire gift amount under Section 56(2)(x) when non-relative gifts exceed ₹50,000', () => {
    const res = evaluateSgbGiftTaxation({
      numberOfGramsGifted: 10,
      goldFairMarketValuePerGram: 7200, // 72,000 value > 50k
      isRecipientRelativeUnderIncomeTaxAct: false,
      isGiftReceivedOnOccasionOfMarriage: false,
      otherGiftsReceivedFromNonRelativesInFy: 0,
      recipientTaxSlabPercent: 30,
    });

    expect(res.isGiftTaxableInHandsOfRecipient).toBe(true);
    expect(res.statutoryExemptionThreshold).toBe(50000);
    expect(res.totalFairMarketValueOfSgbGift).toBe(72000);
    expect(res.taxableIncomeFromOtherSources).toBe(72000); // Entire amount!
    expect(res.taxPayableByRecipient).toBe(Math.round(72000 * 0.312));
    expect(res.donorCapitalGainsExemption).toBe('100%_EXEMPT_SECTION_47_III');
  });

  it('should exempt gifts from relatives regardless of amount', () => {
    const res = evaluateSgbGiftTaxation({
      numberOfGramsGifted: 100, // ₹7,20,000 value
      goldFairMarketValuePerGram: 7200,
      isRecipientRelativeUnderIncomeTaxAct: true, // Father to son
      isGiftReceivedOnOccasionOfMarriage: false,
      otherGiftsReceivedFromNonRelativesInFy: 0,
      recipientTaxSlabPercent: 30,
    });

    expect(res.isGiftTaxableInHandsOfRecipient).toBe(false);
    expect(res.taxableIncomeFromOtherSources).toBe(0);
    expect(res.relationshipStatus).toBe('STATUTORY_RELATIVE_EXEMPT');
  });
});

