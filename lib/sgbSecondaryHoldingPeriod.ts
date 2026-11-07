/**
 * Feature 218: Sovereign Gold Bond (SGB) Secondary Market 1-Year Holding Period Capital Gains Realignment
 * Reference: Finance (No. 2) Act 2024 amendments to Section 2(42A), Section 112 & Section 47(viic).
 */

export interface SgbSecondaryHoldingInput {
  purchasePricePerGram: number; // Secondary market acquisition price
  salePricePerGram: number; // Secondary market sale price on NSE/BSE
  unitsGrams: number;
  holdingPeriodMonths: number;
  investorTaxSlabRatePercent: number; // e.g. 30% for STCG
}

export interface SgbSecondaryHoldingResult {
  holdingClassification: "LONG_TERM_CAPITAL_GAIN_LTCG" | "SHORT_TERM_CAPITAL_GAIN_STCG";
  statutoryThresholdMonths: number; // 12 months post-Finance Act 2024 for listed bonds
  grossCapitalGains: number;
  applicableTaxRatePercent: number; // 12.5% for LTCG post Budget 2024, slab rate for STCG
  taxPayableAmount: number;
  netPostTaxGain: number;
  isIndexationAllowed: boolean; // Indexation abolished for LTCG post-2024
  regulatoryRuleNote: string;
}

export function calculateSgbSecondaryGains(
  input: SgbSecondaryHoldingInput
): SgbSecondaryHoldingResult {
  const {
    purchasePricePerGram,
    salePricePerGram,
    unitsGrams,
    holdingPeriodMonths,
    investorTaxSlabRatePercent,
  } = input;

  const totalCost = unitsGrams * purchasePricePerGram;
  const totalSale = unitsGrams * salePricePerGram;
  const grossGain = Math.max(0, totalSale - totalCost);

  // Budget 2024 Amendment: Listed securities (including listed SGBs on stock exchanges)
  // qualify as Long-Term Capital Assets if held for MORE THAN 12 MONTHS (reduced from 36 months)!
  const isLongTerm = holdingPeriodMonths > 12;

  // Post Budget 2024 Tax Rates:
  // LTCG (> 12m): 12.5% flat (Section 112) without indexation benefit.
  // STCG (<= 12m): Individual income tax slab rate (e.g. 30% + 4% cess = 31.2%).
  const taxRate = isLongTerm ? 12.5 : Number((investorTaxSlabRatePercent * 1.04).toFixed(2));
  const taxPayable = Math.round((grossGain * taxRate) / 100);
  const netGain = grossGain - taxPayable;

  return {
    holdingClassification: isLongTerm ? "LONG_TERM_CAPITAL_GAIN_LTCG" : "SHORT_TERM_CAPITAL_GAIN_STCG",
    statutoryThresholdMonths: 12,
    grossCapitalGains: grossGain,
    applicableTaxRatePercent: taxRate,
    taxPayableAmount: taxPayable,
    netPostTaxGain: netGain,
    isIndexationAllowed: false,
    regulatoryRuleNote: isLongTerm
      ? `Budget 2024 Realignment: Held > 12 months qualifies as LTCG. Taxed at flat 12.5% without indexation under Section 112.`
      : `Held <= 12 months: Classified as STCG. Taxed at individual slab rate of ${taxRate}% (including 4% health & education cess).`,
  };
}

