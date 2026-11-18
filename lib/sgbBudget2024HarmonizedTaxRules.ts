/**
 * Feature 364: Sovereign Gold Bond (SGB) Secondary Market Capital Loss & Budget 2024 Harmonization Engine
 *
 * Statutory References:
 * - Section 47(viic) of the Income-tax Act, 1961 (100% Tax Exemption on RBI Redemption).
 * - Finance (No. 2) Act, 2024 Amendments (Sections 48, 112, 70, and 74 effective July 23, 2024).
 * - RBI Sovereign Gold Bond Consolidated Operational Guidelines.
 *
 * Key Statutory Rules:
 * 1. Dual Redemption Channel Dichotomy:
 *    - Route A: Direct RBI Redemption (8-Year Maturity or 5th/6th/7th Year RBI Buyback Window):
 *      100% TAX-FREE under Section 47(viic). Zero Capital Gains Tax.
 *    - Route B: Secondary Stock Exchange Sale (NSE / BSE):
 *      Section 47(viic) does NOT apply. Subject to standard capital gains taxation.
 * 2. Budget 2024 12-Month Long-Term Harmonization:
 *    - Listed SGBs qualify as Long-Term Capital Assets if held for > 12 MONTHS (reduced from 36 months).
 *    - Flat 12.5% LTCG tax rate (indexation removed across all asset classes).
 *    - STCG (held <= 12 months) taxed at applicable income tax slab rates.
 * 3. Secondary Market Capital Loss Shield:
 *    - Secondary market capital loss (e.g. selling at a discount) can be legally set off against ANY
 *      other Long-Term Capital Gains (Real estate, equities, unlisted shares) under Section 70.
 *    - Unabsorbed loss carried forward for 8 consecutive Assessment Years under Section 74.
 */

export type SgbRedemptionChannel =
  | 'DIRECT_RBI_REDEMPTION_WINDOW' // 100% Tax-Free under 47(viic)
  | 'SECONDARY_STOCK_EXCHANGE_SALE'; // Subject to Budget 2024 rules

export interface SgbBudget2024Input {
  purchasePricePerGram: number; // e.g. ₹5,400
  saleOrRedemptionPricePerGram: number; // e.g. ₹7,200 (or ₹5,000 for loss)
  totalGramsSold: number;
  holdingPeriodMonths: number;
  redemptionChannel: SgbRedemptionChannel;
  otherLtcgGainsAvailableForSetoff?: number; // e.g. Real estate LTCG
  taxpayerSlabRatePercent: number; // e.g. 30%
}

export interface SgbBudget2024Result {
  isLongTermAsset: boolean;
  holdingClassification: 'LONG_TERM_CAPITAL_ASSET' | 'SHORT_TERM_CAPITAL_ASSET';
  totalCostOfAcquisition: number;
  totalGrossRealization: number;
  netGainOrLoss: number;
  isLoss: boolean;
  is100PercentExemptUnderSection47viic: boolean;
  statutoryTaxRatePercent: number; // 0%, 12.5%, or Slab
  taxPayable: number;
  capitalLossAvailableForSetoff: number;
  otherLtcgAbsorbedByLoss: number;
  taxSavedViaLossSetoff: number;
  notes: string[];
}

export function calculateSgbBudget2024TaxStatus(input: SgbBudget2024Input): SgbBudget2024Result {
  const notes: string[] = [];
  const grams = Math.max(0, input.totalGramsSold);
  const cost = Math.max(0, input.purchasePricePerGram) * grams;
  const realization = Math.max(0, input.saleOrRedemptionPricePerGram) * grams;
  const netGainOrLoss = realization - cost;
  const isLoss = netGainOrLoss < 0;
  const slabRate = (input.taxpayerSlabRatePercent || 30) / 100;

  // Budget 2024: 12 months benchmark for listed SGBs
  const isLtcg = input.holdingPeriodMonths > 12;
  const classification = isLtcg ? 'LONG_TERM_CAPITAL_ASSET' : 'SHORT_TERM_CAPITAL_ASSET';

  // Case 1: Direct RBI window / maturity
  if (input.redemptionChannel === 'DIRECT_RBI_REDEMPTION_WINDOW') {
    notes.push(
      'Section 47(viic) Sovereign Immunity: Direct RBI maturity / buyback redemption is 100% EXEMPT from income tax.',
    );
    notes.push('Zero capital gains tax payable on entire appreciation.');

    return {
      isLongTermAsset: isLtcg,
      holdingClassification: classification,
      totalCostOfAcquisition: Math.round(cost),
      totalGrossRealization: Math.round(realization),
      netGainOrLoss: Math.round(netGainOrLoss),
      isLoss: false,
      is100PercentExemptUnderSection47viic: true,
      statutoryTaxRatePercent: 0,
      taxPayable: 0,
      capitalLossAvailableForSetoff: 0,
      otherLtcgAbsorbedByLoss: 0,
      taxSavedViaLossSetoff: 0,
      notes,
    };
  }

  // Case 2: Secondary Exchange Sale
  notes.push('Secondary Exchange Exit: Section 47(viic) exemption does NOT apply on stock exchange sales.');

  if (isLoss) {
    const lossAmount = Math.abs(netGainOrLoss);
    const otherLtcg = Math.max(0, input.otherLtcgGainsAvailableForSetoff || 0);
    const absorbed = isLtcg ? Math.min(lossAmount, otherLtcg) : 0;
    const taxSaved = absorbed * 0.125; // 12.5% saved on other LTCG

    notes.push(
      `Secondary Market Loss Realized: ₹${Math.round(lossAmount).toLocaleString('en-IN')} ${isLtcg ? 'LTCG' : 'STCG'} capital loss.`,
    );
    if (isLtcg) {
      notes.push(
        `Section 70 Set-Off Active: Can set off against any Long-Term Capital Gain (Real estate, shares, mutual funds). Carry forward for 8 AYs under Section 74.`,
      );
    }

    return {
      isLongTermAsset: isLtcg,
      holdingClassification: classification,
      totalCostOfAcquisition: Math.round(cost),
      totalGrossRealization: Math.round(realization),
      netGainOrLoss: Math.round(netGainOrLoss),
      isLoss: true,
      is100PercentExemptUnderSection47viic: false,
      statutoryTaxRatePercent: 0,
      taxPayable: 0,
      capitalLossAvailableForSetoff: Math.round(lossAmount),
      otherLtcgAbsorbedByLoss: Math.round(absorbed),
      taxSavedViaLossSetoff: Math.round(taxSaved),
      notes,
    };
  }

  // Secondary Exchange Gain
  let taxRatePercent = 12.5; // Budget 2024 LTCG rate
  let tax = 0;

  if (isLtcg) {
    tax = netGainOrLoss * 0.125;
    notes.push(
      'Budget 2024 Harmonized Rate: 12.5% flat LTCG tax without indexation (Held > 12 months).',
    );
  } else {
    taxRatePercent = input.taxpayerSlabRatePercent || 30;
    tax = netGainOrLoss * slabRate;
    notes.push(
      `Short-Term Capital Gain: Held <= 12 months, taxed at applicable slab rate (${taxRatePercent}%).`,
    );
  }

  return {
    isLongTermAsset: isLtcg,
    holdingClassification: classification,
    totalCostOfAcquisition: Math.round(cost),
    totalGrossRealization: Math.round(realization),
    netGainOrLoss: Math.round(netGainOrLoss),
    isLoss: false,
    is100PercentExemptUnderSection47viic: false,
    statutoryTaxRatePercent: taxRatePercent,
    taxPayable: Math.round(tax),
    capitalLossAvailableForSetoff: 0,
    otherLtcgAbsorbedByLoss: 0,
    taxSavedViaLossSetoff: 0,
    notes,
  };
}
