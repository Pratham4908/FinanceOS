/**
 * Feature 344: Sovereign Gold Bond (SGB) Premature Inheritance & Capital Gains Exemption Transmission Engine
 *
 * Statutory References:
 * - Section 47(iii) of the Income-tax Act, 1961 (Transmission on Death Not a Transfer).
 * - Section 47(viic) of the Income-tax Act, 1961 (100% Exemption on RBI Redemption of SGB by an Individual).
 * - Section 49(1) (Cost to Deceased Owner Becomes Cost to Nominee / Heir).
 * - Section 2(42A) (Tacking of Holding Period of Deceased Predecessor).
 *
 * Key Statutory Rules:
 * 1. Death Transmission Immunity (Section 47(iii)): Transmission of SGB to nominee or legal heir
 *    on the death of the investor is completely tax-free and exempt from capital gains.
 * 2. Transmission of Section 47(viic) Full Exemption:
 *    - If the nominee/heir holds the transmitted SGB until final RBI maturity (8 years) or exercises
 *      premature redemption through the RBI buyback window (years 5, 6, 7), the entire capital gain
 *      is 100% EXEMPT from income tax under Section 47(viic)!
 * 3. Secondary Market Sale Exception:
 *    - If the nominee sells the transmitted SGB on the secondary stock exchange (NSE/BSE) prior to
 *      RBI redemption, Section 47(viic) exemption is lost; taxed as LTCG @ 12.5% (Budget 2024 rate).
 * 4. Holding Period Tacking: The nominee's holding period begins on the original issue/purchase date
 *    of the deceased investor under Section 2(42A).
 * 5. Cost of Acquisition: Stepped into the shoes of the deceased investor (original issue price).
 */

export type SgbExitRoute =
  | 'RBI_FINAL_MATURITY_OR_BUYBACK_WINDOW' // 100% Tax Free under 47(viic)
  | 'SECONDARY_STOCK_EXCHANGE_SALE'; // Taxable LTCG @ 12.5%

export interface SgbInheritanceInput {
  originalIssuePricePerGram: number; // e.g. ₹3,119
  currentMarketOrRedemptionPricePerGram: number; // e.g. ₹7,500
  totalGramsTransmitted: number;
  yearsHeldByDeceasedInvestor: number;
  yearsHeldByNominee: number;
  exitRoute: SgbExitRoute;
  nomineeTaxSlabRate: number; // e.g. 0.30
}

export interface SgbInheritanceResult {
  totalHoldingTenureYears: number; // Deceased + Nominee tenure
  isLongTermAsset: boolean;
  totalOriginalCost: number;
  totalGrossRealization: number;
  grossCapitalGain: number;
  exemptCapitalGainUnderSection47viic: number;
  taxableCapitalGain: number;
  effectiveTaxRatePercent: number; // 0% or 12.5%
  capitalGainsTaxPayable: number;
  notes: string[];
}

export function calculateSgbInheritanceTaxStatus(
  input: SgbInheritanceInput,
): SgbInheritanceResult {
  const notes: string[] = [];

  const totalHoldingTenureYears =
    input.yearsHeldByDeceasedInvestor + input.yearsHeldByNominee;
  const isLongTermAsset = totalHoldingTenureYears >= 1; // Listed bonds >= 12 months

  const grams = Math.max(0, input.totalGramsTransmitted);
  const totalOriginalCost = Math.round(grams * input.originalIssuePricePerGram);
  const totalGrossRealization = Math.round(grams * input.currentMarketOrRedemptionPricePerGram);
  const grossCapitalGain = Math.max(0, totalGrossRealization - totalOriginalCost);

  notes.push(
    `Section 49(1) & 2(42A): Nominee inherits deceased owner original cost (₹${input.originalIssuePricePerGram}/g) and tacking period (${totalHoldingTenureYears} total years).`,
  );
  notes.push('Section 47(iii): Transmission of bond upon death of holder is 100% tax-free.');

  if (input.exitRoute === 'RBI_FINAL_MATURITY_OR_BUYBACK_WINDOW') {
    // 100% tax free under Section 47(viic)
    notes.push(
      'Section 47(viic) Full Immunity: Sovereign gold bond redeemed directly with RBI by individual nominee is 100% EXEMPT from capital gains tax!',
    );
    return {
      totalHoldingTenureYears,
      isLongTermAsset,
      totalOriginalCost,
      totalGrossRealization,
      grossCapitalGain,
      exemptCapitalGainUnderSection47viic: grossCapitalGain,
      taxableCapitalGain: 0,
      effectiveTaxRatePercent: 0,
      capitalGainsTaxPayable: 0,
      notes,
    };
  } else {
    // Sold on secondary exchange: Budget 2024 LTCG @ 12.5% without indexation
    const tax = Math.round(grossCapitalGain * 0.125 * 1.04); // 12.5% + 4% cess
    notes.push(
      'Secondary Exchange Sale: Section 47(viic) exemption lost. Taxed as LTCG at Budget 2024 rate of 12.5% (+4% cess).',
    );
    return {
      totalHoldingTenureYears,
      isLongTermAsset,
      totalOriginalCost,
      totalGrossRealization,
      grossCapitalGain,
      exemptCapitalGainUnderSection47viic: 0,
      taxableCapitalGain: grossCapitalGain,
      effectiveTaxRatePercent: 12.5,
      capitalGainsTaxPayable: tax,
      notes,
    };
  }
}
