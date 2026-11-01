export type SgbExitRoute = 'RBI_SOVEREIGN_MATURITY_REDEMPTION' | 'SECONDARY_MARKET_SALE';

export interface SgbBudget2024Input {
  goldGramsHolding: number; // e.g. 100 grams
  purchasePricePerGramInr: number; // e.g. ₹4,500
  marketSalePricePerGramInr: number; // e.g. ₹7,200
  holdingPeriodMonths: number; // e.g. 48 months (4 years)
  exitRoute: SgbExitRoute;
  investorTaxSlabPct?: number; // e.g. 30%
}

export interface SgbBudget2024Report {
  totalPurchaseCostInr: number;
  grossRedemptionProceedsInr: number;
  grossCapitalGainsInr: number;
  isLongTermCapitalAsset: boolean; // Holding > 12 months for listed SGB
  applicableTaxRatePct: number; // 0% for RBI redemption, 12.5% for LTCG secondary, slab for STCG
  capitalGainsTaxPayableInr: number;
  netPostTaxRealizationInr: number;
  taxSavedByHoldingTillRbiRedemptionInr: number;
  statutoryExemptionSection: string;
  actionableRecommendation: string;
}

export const SGB_LISTED_LTCG_HOLDING_MONTHS = 12;
export const BUDGET_2024_SGB_LTCG_TAX_RATE_PCT = 12.5;

/**
 * Models Finance Act (No. 2) 2024 taxation rules for Sovereign Gold Bonds (SGB),
 * evaluating Section 47(viic) sovereign maturity exemption vs 12.5% secondary market LTCG.
 */
export function calculateSgbBudget2024Tax(input: SgbBudget2024Input): SgbBudget2024Report {
  const grams = Math.max(1, input.goldGramsHolding);
  const buyCost = Math.round(grams * Math.max(1, input.purchasePricePerGramInr));
  const saleProceeds = Math.round(grams * Math.max(1, input.marketSalePricePerGramInr));
  const gains = Math.max(0, saleProceeds - buyCost);
  const slabRate = ((input.investorTaxSlabPct ?? 30) / 100) * 1.04;
  const isLtcg = input.holdingPeriodMonths > SGB_LISTED_LTCG_HOLDING_MONTHS;

  if (input.exitRoute === 'RBI_SOVEREIGN_MATURITY_REDEMPTION') {
    // 100% Tax-Free under Section 47(viic) on redemption with RBI
    const taxIfSoldSecondary = isLtcg
      ? Math.round(gains * (BUDGET_2024_SGB_LTCG_TAX_RATE_PCT / 100) * 1.04)
      : Math.round(gains * slabRate);

    return {
      totalPurchaseCostInr: buyCost,
      grossRedemptionProceedsInr: saleProceeds,
      grossCapitalGainsInr: gains,
      isLongTermCapitalAsset: isLtcg,
      applicableTaxRatePct: 0,
      capitalGainsTaxPayableInr: 0,
      netPostTaxRealizationInr: saleProceeds,
      taxSavedByHoldingTillRbiRedemptionInr: taxIfSoldSecondary,
      statutoryExemptionSection: 'Section 47(viic) of Income Tax Act (100% Sovereign Exemption)',
      actionableRecommendation: `100% TAX-FREE PROCEEDS! Redeeming directly with RBI ensures ₹0 capital gains tax, saving ₹${taxIfSoldSecondary.toLocaleString('en-IN')} vs secondary market sale.`,
    };
  }

  // Secondary Market Sale on Exchange post Finance Act 2024
  let taxRatePct = 0;
  let tax = 0;

  if (isLtcg) {
    taxRatePct = BUDGET_2024_SGB_LTCG_TAX_RATE_PCT;
    tax = Math.round(gains * (taxRatePct / 100) * 1.04);
  } else {
    taxRatePct = (input.investorTaxSlabPct ?? 30);
    tax = Math.round(gains * slabRate);
  }

  const netRealization = saleProceeds - tax;

  return {
    totalPurchaseCostInr: buyCost,
    grossRedemptionProceedsInr: saleProceeds,
    grossCapitalGainsInr: gains,
    isLongTermCapitalAsset: isLtcg,
    applicableTaxRatePct: taxRatePct,
    capitalGainsTaxPayableInr: tax,
    netPostTaxRealizationInr: netRealization,
    taxSavedByHoldingTillRbiRedemptionInr: 0,
    statutoryExemptionSection: isLtcg ? 'Section 112 (12.5% LTCG without indexation)' : 'Section 56 / Slab Rate (STCG)',
    actionableRecommendation: `WARNING: Selling on secondary exchange triggers ₹${tax.toLocaleString('en-IN')} tax drag (${taxRatePct}%). Hold until RBI redemption window to make entire ₹${gains.toLocaleString('en-IN')} gain 100% tax-free!`,
  };
}
