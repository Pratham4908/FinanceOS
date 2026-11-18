/**
 * Feature 313: Sovereign Gold Bond (SGB) Gift to Relatives vs Non-Relatives
 * (Section 56(2)(x) & Capital Gains Exemption Transfer)
 * 
 * Statutory Income Tax Act Provisions:
 * - Governed by Section 56(2)(x) (Gift Taxation) and Section 47(viic) (Redemption Exemption).
 * 1) Gifting Stage (Section 56(2)(x)):
 *    - Gift to "Relative" under Section 56(2)(x) Explanation (e):
 *      (Spouse, brother/sister, brother/sister of spouse, lineal ascendant/descendant of individual/spouse).
 *      -> 100% COMPLETELY EXEMPT from tax in hands of recipient, regardless of fair market value!
 *    - Gift to "Non-Relative" (friend, fiancé, distant cousin):
 *      -> If aggregate FMV of movable property received without consideration exceeds ₹50,000 in a financial year,
 *         the ENTIRE fair market value is taxable in the hands of the recipient as "Income from Other Sources"!
 * 
 * 2) Future Capital Gains on Redemption by Recipient (Section 47(viic)):
 *    - Section 47(viic) states: Any transfer by way of redemption of Sovereign Gold Bonds by an individual is NOT
 *      regarded as a transfer (100% Tax-Free capital gains).
 *    - Crucially, this statutory exemption applies to ANY individual who holds the SGB at redemption,
 *      INCLUDING A RECIPIENT WHO RECEIVED THE BOND AS A GIFT!
 * 
 * 3) Secondary Market Sale before RBI Maturity:
 *    - Under Section 49(1), the cost of acquisition to the recipient is deemed to be the cost to the previous owner (donor).
 *    - Under Section 2(42A) Explanation 1(b), the holding period includes the period for which the donor held the bond.
 */

export interface SgbGiftInput {
  quantityGrams: number;
  currentFairMarketPricePerGram: number; // e.g. ₹7,500
  donorOriginalPurchasePricePerGram: number; // e.g. ₹4,800
  isRecipientRelativeUnderSec56: boolean;
  holdsGiftUntilRbiRedemption: boolean;
}

export interface SgbGiftResult {
  totalGiftFairMarketValue: number;
  isTaxableAtGiftStage: boolean;
  taxableGiftIncomeUnder56_2_x: number;
  isEligibleForSec47viicRedemptionExemption: boolean;
  deemedCostOfAcquisitionPerGram: number;
  unrealizedGainAtGiftDate: number;
  giftTaxSummary: string;
  futureRedemptionTaxSummary: string;
  statutoryChecklist: string[];
}

export const SEC_56_GIFT_EXEMPTION_THRESHOLD = 50000; // ₹50,000

export function evaluateSgbGiftTaxation(input: SgbGiftInput): SgbGiftResult {
  const {
    quantityGrams,
    currentFairMarketPricePerGram,
    donorOriginalPurchasePricePerGram,
    isRecipientRelativeUnderSec56,
    holdsGiftUntilRbiRedemption,
  } = input;

  const totalFmv = quantityGrams * currentFairMarketPricePerGram;
  const unrealizedGain = (currentFairMarketPricePerGram - donorOriginalPurchasePricePerGram) * quantityGrams;

  let isTaxableAtGift = false;
  let taxableGiftIncome = 0;
  let giftSummary = "";

  if (isRecipientRelativeUnderSec56) {
    isTaxableAtGift = false;
    taxableGiftIncome = 0;
    giftSummary =
      "Exempt under Section 56(2)(x) Proviso: Gift from a defined relative (spouse, sibling, lineal ascendant/descendant) is 100% tax-free regardless of value.";
  } else {
    // Non-relative
    if (totalFmv > SEC_56_GIFT_EXEMPTION_THRESHOLD) {
      isTaxableAtGift = true;
      taxableGiftIncome = totalFmv; // Entire FMV is taxed
      giftSummary = `Taxable under Section 56(2)(x): Gift from non-relative exceeds ₹50,000 threshold. Entire fair market value of ₹${totalFmv.toLocaleString(
        "en-IN"
      )} is taxable in recipient's hands under 'Income from Other Sources'.`;
    } else {
      isTaxableAtGift = false;
      taxableGiftIncome = 0;
      giftSummary = `Exempt under Section 56(2)(x): Gift value of ₹${totalFmv.toLocaleString(
        "en-IN"
      )} is within the ₹50,000 annual non-relative exemption threshold.`;
    }
  }

  const isRedemptionExempt = holdsGiftUntilRbiRedemption;
  const redemptionSummary = isRedemptionExempt
    ? "Section 47(viic) Exemption Retained: When the recipient holds the gifted SGBs until RBI redemption, 100% of capital gains remain completely tax-free!"
    : "Secondary Market Exit: If sold on exchange before RBI maturity, taxed under Section 112 with donor's cost of acquisition (Sec 49(1)) and combined holding period.";

  const statutoryChecklist: string[] = [
    `Donor purchase cost of ₹${donorOriginalPurchasePricePerGram.toLocaleString(
      "en-IN"
    )}/gm transfers to recipient as deemed cost under Section 49(1).`,
    `Donor holding period is added to recipient's holding period under Section 2(42A).`,
    `Semi-annual 2.5% coupon interest after gift transfer date belongs to recipient and is taxable in recipient's hands.`,
  ];

  return {
    totalGiftFairMarketValue: totalFmv,
    isTaxableAtGiftStage: isTaxableAtGift,
    taxableGiftIncomeUnder56_2_x: taxableGiftIncome,
    isEligibleForSec47viicRedemptionExemption: isRedemptionExempt,
    deemedCostOfAcquisitionPerGram: donorOriginalPurchasePricePerGram,
    unrealizedGainAtGiftDate: unrealizedGain,
    giftTaxSummary: giftSummary,
    futureRedemptionTaxSummary: redemptionSummary,
    statutoryChecklist,
  };
}

