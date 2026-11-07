/**
 * Feature 251: Sovereign Gold Bond (SGB) Gift to Non-Relative ₹50,000 Tax Trigger (Section 56(2)(x))
 * Reference: Section 56(2)(x), Section 47(iii) of Income Tax Act 1961.
 */

export interface SgbGiftInput {
  numberOfGramsGifted: number; // e.g. 15 grams
  goldFairMarketValuePerGram: number; // e.g. ₹7,200/g
  isRecipientRelativeUnderIncomeTaxAct: boolean;
  isGiftReceivedOnOccasionOfMarriage: boolean;
  otherGiftsReceivedFromNonRelativesInFy: number;
  recipientTaxSlabPercent: number; // e.g. 30%
}

export interface SgbGiftResult {
  isGiftTaxableInHandsOfRecipient: boolean;
  donorCapitalGainsExemption: "100%_EXEMPT_SECTION_47_III";
  totalFairMarketValueOfSgbGift: number;
  aggregateNonRelativeGiftsInFy: number;
  statutoryExemptionThreshold: number; // ₹50,000
  taxableIncomeFromOtherSources: number; // Entire value if > ₹50k!
  taxPayableByRecipient: number;
  relationshipStatus: "STATUTORY_RELATIVE_EXEMPT" | "MARRIAGE_EXEMPT" | "NON_RELATIVE_SUBJECT_TO_50K_LIMIT";
  complianceNotice: string;
}

const SECTION_56_2_X_THRESHOLD = 50000; // ₹50k

export function evaluateSgbGiftTaxation(input: SgbGiftInput): SgbGiftResult {
  const {
    numberOfGramsGifted,
    goldFairMarketValuePerGram,
    isRecipientRelativeUnderIncomeTaxAct,
    isGiftReceivedOnOccasionOfMarriage,
    otherGiftsReceivedFromNonRelativesInFy,
    recipientTaxSlabPercent,
  } = input;

  const sgbValue = numberOfGramsGifted * goldFairMarketValuePerGram;
  const isExemptByRelation = isRecipientRelativeUnderIncomeTaxAct;
  const isExemptByMarriage = isGiftReceivedOnOccasionOfMarriage;

  if (isExemptByRelation || isExemptByMarriage) {
    return {
      isGiftTaxableInHandsOfRecipient: false,
      donorCapitalGainsExemption: "100%_EXEMPT_SECTION_47_III",
      totalFairMarketValueOfSgbGift: sgbValue,
      aggregateNonRelativeGiftsInFy: 0,
      statutoryExemptionThreshold: SECTION_56_2_X_THRESHOLD,
      taxableIncomeFromOtherSources: 0,
      taxPayableByRecipient: 0,
      relationshipStatus: isExemptByMarriage
        ? "MARRIAGE_EXEMPT"
        : "STATUTORY_RELATIVE_EXEMPT",
      complianceNotice: isExemptByMarriage
        ? "Occasion of Marriage Exemption: SGB gift of any value is completely tax-free under Section 56(2)(x) proviso (b)."
        : "Statutory Relative Exemption: Transfer between defined relatives (spouse/sibling/lineal ascendant/descendant) is 100% tax-free under Section 56(2)(x) proviso (a).",
    };
  }

  // Non-relative evaluation:
  const aggregateGifts = otherGiftsReceivedFromNonRelativesInFy + sgbValue;
  const isTaxable = aggregateGifts > SECTION_56_2_X_THRESHOLD;

  // Crucial Section 56(2)(x) rule: If total exceeds ₹50,000, the WHOLE amount is taxable, not just the excess!
  const taxableAmount = isTaxable ? aggregateGifts : 0;
  const taxPayable = Math.round(taxableAmount * ((recipientTaxSlabPercent * 1.04) / 100));

  return {
    isGiftTaxableInHandsOfRecipient: isTaxable,
    donorCapitalGainsExemption: "100%_EXEMPT_SECTION_47_III",
    totalFairMarketValueOfSgbGift: sgbValue,
    aggregateNonRelativeGiftsInFy: aggregateGifts,
    statutoryExemptionThreshold: SECTION_56_2_X_THRESHOLD,
    taxableIncomeFromOtherSources: taxableAmount,
    taxPayableByRecipient: taxPayable,
    relationshipStatus: "NON_RELATIVE_SUBJECT_TO_50K_LIMIT",
    complianceNotice: isTaxable
      ? `SECTION 56(2)(x) TAX TRIGGERED: Aggregate non-relative gifts (₹${aggregateGifts.toLocaleString()}) exceed ₹50,000 threshold. Under Indian tax law, the ENTIRE sum of ₹${aggregateGifts.toLocaleString()} is deemed as 'Income from Other Sources' and taxed at ${recipientTaxSlabPercent}% slab (Tax: ₹${taxPayable.toLocaleString()}).`
      : `Tax-Free Gift: Total non-relative gifts in FY (₹${aggregateGifts.toLocaleString()}) are within the statutory ₹50,000 ceiling. Zero tax for recipient.`,
  };
}

