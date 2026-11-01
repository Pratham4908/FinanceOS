export interface PortfolioHolding {
  id: string;
  symbol: string;
  name: string;
  quantity: number;
  buyPrice: number;
  currentPrice: number;
  purchaseDate: string; // ISO date
  assetType: "equity" | "mutual_fund" | "etf" | "crypto";
}

export interface HarvestCandidate {
  holding: PortfolioHolding;
  unrealizedGainLoss: number;
  holdingDays: number;
  isLongTerm: boolean;
  applicableTaxRatePct: number;
  estimatedTaxSavings: number;
}

export interface TaxHarvestReport {
  totalUnrealizedGains: number;
  totalUnrealizedLosses: number;
  totalHarvestableLoss: number;
  estimatedTaxSavings: number;
  candidates: HarvestCandidate[];
  ltcgExemptionRemaining: number; // ₹1,25,000 exemption limit under Section 112A
  recommendation: string;
}

/**
 * Union Budget 2024 revised rates:
 * - Equity STCG: 20% (holding period <= 365 days)
 * - Equity LTCG: 12.5% (holding period > 365 days, above ₹1.25 Lakh exemption)
 */
export const STCG_RATE = 0.20;
export const LTCG_RATE = 0.125;
export const LTCG_EXEMPTION_LIMIT = 125000;

/**
 * Evaluates holdings for Tax-Loss Harvesting opportunities.
 */
export function evaluateTaxLossHarvesting(
  holdings: PortfolioHolding[],
  asOfDate: Date = new Date()
): TaxHarvestReport {
  let totalGains = 0;
  let totalLosses = 0;
  let harvestableLoss = 0;
  let totalTaxSavings = 0;
  const candidates: HarvestCandidate[] = [];

  for (const h of holdings) {
    const costBasis = h.quantity * h.buyPrice;
    const currentVal = h.quantity * h.currentPrice;
    const gainLoss = currentVal - costBasis;

    const buyDate = new Date(h.purchaseDate);
    const diffTime = Math.abs(asOfDate.getTime() - buyDate.getTime());
    const holdingDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    const isLongTerm = holdingDays > 365;

    if (gainLoss >= 0) {
      totalGains += gainLoss;
    } else {
      const loss = Math.abs(gainLoss);
      totalLosses += loss;
      harvestableLoss += loss;

      const taxRate = isLongTerm ? LTCG_RATE : STCG_RATE;
      const taxSaved = Math.round(loss * taxRate);
      totalTaxSavings += taxSaved;

      candidates.push({
        holding: h,
        unrealizedGainLoss: gainLoss,
        holdingDays,
        isLongTerm,
        applicableTaxRatePct: Math.round(taxRate * 100),
        estimatedTaxSavings: taxSaved,
      });
    }
  }

  // Sort candidates by highest potential tax savings first
  candidates.sort((a, b) => b.estimatedTaxSavings - a.estimatedTaxSavings);

  const ltcgExemptionRemaining = Math.max(0, LTCG_EXEMPTION_LIMIT - Math.max(0, totalGains));

  let recommendation = "Portfolio is optimally harvested. No immediate loss harvesting required.";
  if (candidates.length > 0) {
    recommendation = `Harvesting ${candidates.length} positions could legally shield up to ₹${totalTaxSavings.toLocaleString("en-IN")} in capital gains tax before FY ends.`;
  }

  return {
    totalUnrealizedGains: Math.round(totalGains),
    totalUnrealizedLosses: Math.round(totalLosses),
    totalHarvestableLoss: Math.round(harvestableLoss),
    estimatedTaxSavings: totalTaxSavings,
    candidates,
    ltcgExemptionRemaining,
    recommendation,
  };
}

