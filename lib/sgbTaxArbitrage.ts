export interface SgbTaxArbitrageInput {
  holdingMethod: "rbi_primary_or_premature_redemption" | "secondary_exchange_sale_over_12m" | "secondary_exchange_sale_under_12m";
  purchasePricePerGramInr: number; // e.g. ₹4,500
  salePricePerGramInr: number; // e.g. ₹7,800
  quantityGrams: number; // e.g. 50
  investorTaxSlabRatePct?: number; // 30% (+ 4% cess)
}

export interface SgbTaxArbitrageReport {
  holdingMethod: SgbTaxArbitrageInput["holdingMethod"];
  totalCostInr: number;
  totalSaleProceedsInr: number;
  grossCapitalGainsInr: number;
  applicableTaxRatePct: number;
  taxPayableInr: number;
  netPostTaxProceedsInr: number;
  isCompletelyTaxFree: boolean;
  legalProvision: string;
}

/**
 * Calculates Sovereign Gold Bond Capital Gains Tax under Finance Act 2024.
 * 1. Redemption via RBI (either 8-year final maturity or 5th-7th year window): 100% Tax-Free under Sec 47(viic).
 * 2. Sale on stock exchange (Secondary Market):
 *    - Held > 12 months: 12.5% LTCG without indexation.
 *    - Held <= 12 months: Taxed at slab rates (STCG).
 */
export function calculateSgbTaxArbitrage(input: SgbTaxArbitrageInput): SgbTaxArbitrageReport {
  const costPerGram = Math.max(1, input.purchasePricePerGramInr);
  const salePerGram = Math.max(costPerGram, input.salePricePerGramInr);
  const qty = Math.max(1, input.quantityGrams);
  const slabRate = ((input.investorTaxSlabRatePct ?? 30) / 100) * 1.04;

  const totalCost = costPerGram * qty;
  const totalProceeds = salePerGram * qty;
  const grossGains = totalProceeds - totalCost;

  let taxRate = 0;
  let taxPayable = 0;
  let isTaxFree = false;
  let legal = "";

  if (input.holdingMethod === "rbi_primary_or_premature_redemption") {
    taxRate = 0;
    taxPayable = 0;
    isTaxFree = true;
    legal = "Section 47(viic): Redemption of Sovereign Gold Bonds by an individual through RBI is 100% exempt from capital gains tax.";
  } else if (input.holdingMethod === "secondary_exchange_sale_over_12m") {
    taxRate = 12.5;
    taxPayable = Math.round(grossGains * 0.125);
    isTaxFree = false;
    legal = "Finance Act 2024 Section 112: Secondary exchange transfer held >12 months taxed at flat 12.5% LTCG.";
  } else {
    taxRate = Number((slabRate * 100).toFixed(1));
    taxPayable = Math.round(grossGains * slabRate);
    isTaxFree = false;
    legal = "Short-term capital gain on secondary sale held <=12 months taxed at normal applicable slab rate.";
  }

  return {
    holdingMethod: input.holdingMethod,
    totalCostInr: totalCost,
    totalSaleProceedsInr: totalProceeds,
    grossCapitalGainsInr: grossGains,
    applicableTaxRatePct: taxRate,
    taxPayableInr: taxPayable,
    netPostTaxProceedsInr: totalProceeds - taxPayable,
    isCompletelyTaxFree: isTaxFree,
    legalProvision: legal,
  };
}

