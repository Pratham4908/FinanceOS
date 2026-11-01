export interface UnlistedSharesInput {
  numberOfShares: number;
  salePricePerShareInr: number;
  purchasePricePerShareInr: number;
  holdingPeriodMonths: number;
  saleDateIso?: string; // post-Budget 2024 (23-Jul-2024 onwards)
  taxSlabRatePct?: number; // e.g. 30% for STCG
  bookValueOfAssetsInr?: number; // For Rule 11UA Fair Market Value
  liabilitiesInr?: number;
  paidUpEquitySharesCount?: number;
}

export interface UnlistedSharesReport {
  totalPurchaseCostInr: number;
  totalSaleProceedsInr: number;
  grossCapitalGainInr: number;
  isLongTermCapitalGain: boolean; // 24 months for unlisted shares (Budget 2024)
  holdingPeriodMonths: number;
  applicableTaxRatePct: number; // 12.5% for LTCG post July 2024 without indexation, or slab rate for STCG
  estimatedTaxPayableInr: number;
  netPostTaxProfitInr: number;
  rule11UaFairMarketValuePerShareInr?: number;
  taxNotes: string;
}

export const UNLISTED_LTCG_HOLDING_MONTHS = 24; // 24 months post Budget 2024
export const UNLISTED_LTCG_TAX_RATE_PCT = 12.5; // Flat 12.5% without indexation

/**
 * Calculates capital gains taxation and Rule 11UA Fair Market Value (FMV)
 * for unlisted equities, startup shares, and pre-IPO instruments under Finance Act 2024 rules.
 */
export function calculateUnlistedSharesTax(input: UnlistedSharesInput): UnlistedSharesReport {
  const shares = Math.max(1, input.numberOfShares);
  const buyPrice = Math.max(0, input.purchasePricePerShareInr);
  const sellPrice = Math.max(0, input.salePricePerShareInr);
  const months = Math.max(0, input.holdingPeriodMonths);
  const slabRate = (input.taxSlabRatePct ?? 30) * 1.04;

  const totalCost = Math.round(shares * buyPrice);
  const totalProceeds = Math.round(shares * sellPrice);
  const gain = Math.max(0, totalProceeds - totalCost);

  const isLTCG = months >= UNLISTED_LTCG_HOLDING_MONTHS;
  let taxRatePct = slabRate;
  let taxPayable = 0;

  if (isLTCG) {
    taxRatePct = UNLISTED_LTCG_TAX_RATE_PCT * 1.04; // 12.5% + 4% cess = 13%
    taxPayable = Math.round(gain * (taxRatePct / 100));
  } else {
    taxPayable = Math.round(gain * (slabRate / 100));
  }

  const netProfit = gain - taxPayable;

  // Rule 11UA(1)(c)(b) Fair Market Value (FMV) = (A - L) / PE * (PV)
  let rule11UaFmv: number | undefined;
  if (
    input.bookValueOfAssetsInr !== undefined &&
    input.liabilitiesInr !== undefined &&
    input.paidUpEquitySharesCount &&
    input.paidUpEquitySharesCount > 0
  ) {
    const netWorth = Math.max(0, input.bookValueOfAssetsInr - input.liabilitiesInr);
    rule11UaFmv = Number((netWorth / input.paidUpEquitySharesCount).toFixed(2));
  }

  return {
    totalPurchaseCostInr: totalCost,
    totalSaleProceedsInr: totalProceeds,
    grossCapitalGainInr: gain,
    isLongTermCapitalGain: isLTCG,
    holdingPeriodMonths: months,
    applicableTaxRatePct: Number(taxRatePct.toFixed(2)),
    estimatedTaxPayableInr: taxPayable,
    netPostTaxProfitInr: netProfit,
    rule11UaFairMarketValuePerShareInr: rule11UaFmv,
    taxNotes: isLTCG
      ? 'Held for >= 24 months. Subject to flat 12.5% LTCG without indexation under Finance (No. 2) Act 2024.'
      : 'Held for < 24 months. Classified as STCG and taxed at individual income tax slab rates.',
  };
}

