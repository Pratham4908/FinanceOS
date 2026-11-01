export interface HoldingGainProfile {
  id: string;
  name: string;
  unrealizedLtcgInr: number;
  currentValueInr: number;
  isEligibleLtcg: boolean; // held > 12 months for listed equity
}

export interface TaxHarvestConfig {
  holdings: HoldingGainProfile[];
  alreadyRealizedLtcgThisFinancialYearInr?: number; // e.g. ₹25,000
}

export interface TaxGainHarvestReport {
  statutoryExemptionLimitInr: number; // ₹1,25,000 under Section 112A
  alreadyRealizedLtcgInr: number;
  remainingTaxFreeExemptionInr: number;
  harvestableLtcgInr: number;
  recommendedHarvestAmountInr: number; // amount of holdings to sell & rebuy
  directTaxSavedAt12_5PctInr: number; // 12.5% of harvested gain
  harvestingCandidates: {
    name: string;
    gainToHarvestInr: number;
    recommendedSaleValueInr: number;
  }[];
  financialYearDeadline: string; // "31st March"
  verdict: string;
}

export const SECTION_112A_LTCG_EXEMPTION = 125000; // ₹1,25,000 limit post-Budget 2024

/**
 * Calculates Section 112A Tax Gain Harvesting to reset cost basis and save ₹15,625/yr tax-free.
 */
export function calculateTaxGainHarvesting(config: TaxHarvestConfig): TaxGainHarvestReport {
  const alreadyRealized = Math.max(0, config.alreadyRealizedLtcgThisFinancialYearInr || 0);
  const remainingExemption = Math.max(0, SECTION_112A_LTCG_EXEMPTION - alreadyRealized);

  const eligibleHoldings = config.holdings.filter((h) => h.isEligibleLtcg && h.unrealizedLtcgInr > 0);
  const totalEligibleGain = eligibleHoldings.reduce((sum, h) => sum + h.unrealizedLtcgInr, 0);

  let currentCap = remainingExemption;
  const candidates: TaxGainHarvestReport["harvestingCandidates"] = [];
  let totalHarvestedGain = 0;
  let totalRecommendedSaleValue = 0;

  for (const h of eligibleHoldings) {
    if (currentCap <= 0) break;
    const gainToHarvest = Math.min(currentCap, h.unrealizedLtcgInr);
    // Proportion of current value to sell: (gainToHarvest / unrealizedLtcg) * currentValue
    const saleValue = Math.round((gainToHarvest / h.unrealizedLtcgInr) * h.currentValueInr);

    candidates.push({
      name: h.name,
      gainToHarvestInr: gainToHarvest,
      recommendedSaleValueInr: saleValue,
    });

    totalHarvestedGain += gainToHarvest;
    totalRecommendedSaleValue += saleValue;
    currentCap -= gainToHarvest;
  }

  // 12.5% LTCG tax saved permanently:
  const taxSaved = Math.round(totalHarvestedGain * 0.125);

  const verdict =
    totalHarvestedGain > 0
      ? `🎯 Harvest ₹${totalHarvestedGain.toLocaleString("en-IN")} in LTCG before March 31st to permanently save ₹${taxSaved.toLocaleString("en-IN")} in tax without changing your portfolio!`
      : "No harvestable gains or Section 112A exemption already fully utilized.";

  return {
    statutoryExemptionLimitInr: SECTION_112A_LTCG_EXEMPTION,
    alreadyRealizedLtcgInr: alreadyRealized,
    remainingTaxFreeExemptionInr: remainingExemption,
    harvestableLtcgInr: totalEligibleGain,
    recommendedHarvestAmountInr: totalRecommendedSaleValue,
    directTaxSavedAt12_5PctInr: taxSaved,
    harvestingCandidates: candidates,
    financialYearDeadline: "31st March",
    verdict,
  };
}

