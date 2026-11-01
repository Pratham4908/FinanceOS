/**
 * Feature 200: Sovereign Gold Bond (SGB) Gift & Transfer Tax Shield (Section 56(2)(x) & Relative Exemption)
 * Reference: Section 47(iii), Section 56(2)(x), Section 49(1) of Income Tax Act 1961.
 */

export type GiftRecipientRelationship =
  | "SPOUSE"
  | "BROTHER_SISTER"
  | "LINEAL_ASCENDANT_PARENTS_GRANDPARENTS"
  | "LINEAL_DESCENDANT_CHILDREN_GRANDCHILDREN"
  | "SPOUSE_OF_SIBLING_OR_LINEAL_DESCENDANT"
  | "FRIEND_OR_NON_RELATIVE";

export interface SgbGiftInput {
  unitsGrams: number;
  originalPurchasePricePerGram: number; // Donor's cost of acquisition
  currentFairMarketPricePerGram: number;
  recipientRelationship: GiftRecipientRelationship;
  isOccasionOfMarriage: boolean; // Exempt under 56(2)(x) even for non-relatives
}

export interface SgbGiftResult {
  isGiftTaxExemptInHandsOfRecipient: boolean;
  isTransferTaxExemptForDonor: boolean; // Section 47(iii) exempts gifts from capital gains for donor
  fairMarketValueTotal: number;
  taxableGiftAmountRecipient: number;
  costOfAcquisitionSteppedOverToRecipient: number; // Section 49(1) cost substitution
  holdingPeriodTackedOn: boolean; // Section 2(42A) period includes donor's period
  statutoryExemptionClause: string;
  taxAdvisory: string;
}

const GIFT_TAX_GENERAL_THRESHOLD = 50000; // ₹50,000 threshold for non-relatives

export function evaluateSgbGiftTaxation(input: SgbGiftInput): SgbGiftResult {
  const {
    unitsGrams,
    originalPurchasePricePerGram,
    currentFairMarketPricePerGram,
    recipientRelationship,
    isOccasionOfMarriage,
  } = input;

  const totalFairMarketVal = Math.round(unitsGrams * currentFairMarketPricePerGram);
  const donorTotalCost = Math.round(unitsGrams * originalPurchasePricePerGram);

  // Donor side: Under Section 47(iii), any transfer of a capital asset under a gift or will is NOT regarded as a transfer.
  // Hence ZERO capital gains tax for donor!
  const isTransferExemptDonor = true;

  // Recipient side: Under Section 56(2)(x):
  // 1. Gift from a "relative" is 100% EXEMPT with no monetary limit!
  // 2. Gift on occasion of the marriage of the individual is 100% EXEMPT!
  // 3. For non-relatives: If aggregate FMV <= ₹50,000, it is exempt; if > ₹50,000, entire amount is taxable!
  const isRelative = recipientRelationship !== "FRIEND_OR_NON_RELATIVE";
  const isExemptRecipient = isRelative || isOccasionOfMarriage || totalFairMarketVal <= GIFT_TAX_GENERAL_THRESHOLD;

  const taxableAmount = isExemptRecipient ? 0 : totalFairMarketVal;

  let clause = "";
  if (isRelative) {
    clause = "Section 56(2)(x) Proviso: Defined Relative Exemption (100% Tax-Free)";
  } else if (isOccasionOfMarriage) {
    clause = "Section 56(2)(x) Proviso: Marriage Occasion Exemption (100% Tax-Free)";
  } else if (totalFairMarketVal <= GIFT_TAX_GENERAL_THRESHOLD) {
    clause = "Section 56(2)(x): Fair Market Value within ₹50,000 Threshold";
  } else {
    clause = "Section 56(2)(x): Taxable under Income from Other Sources (Exceeds ₹50k non-relative limit)";
  }

  return {
    isGiftTaxExemptInHandsOfRecipient: isExemptRecipient,
    isTransferTaxExemptForDonor: isTransferExemptDonor,
    fairMarketValueTotal: totalFairMarketVal,
    taxableGiftAmountRecipient: taxableAmount,
    costOfAcquisitionSteppedOverToRecipient: donorTotalCost,
    holdingPeriodTackedOn: true,
    statutoryExemptionClause: clause,
    taxAdvisory: isExemptRecipient
      ? `Transfer completely tax-free for both donor (Sec 47(iii)) and recipient. Under Section 49(1), recipient inherits donor's purchase cost (₹${originalPurchasePricePerGram}/g) and holding period.`
      : `Taxable alert: Transfer to non-relative exceeds ₹50,000 FMV. Recipient must declare ₹${totalFairMarketVal.toLocaleString()} as taxable income under Section 56(2)(x).`,
  };
}
