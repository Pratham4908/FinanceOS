export interface CryptoTradeItem {
  id: string;
  coinName: string;
  saleProceedsInr: number;
  costOfAcquisitionInr: number;
}

export interface CryptoTaxConfig {
  trades: CryptoTradeItem[];
  isSpecifiedPerson?: boolean; // ₹50,000 threshold for individuals without business income, ₹10,000 otherwise
}

export interface CryptoTaxReport {
  totalSaleProceedsInr: number;
  totalCostOfAcquisitionInr: number;
  profitableTradesGainsInr: number;
  lossMakingTradesLossInr: number;
  taxableGainsUnderSection115bbhInr: number; // NO SETOFF of losses allowed!
  totalTaxPayableAt31_2PctInr: number; // 30% flat tax + 4% cess
  total1PctTdsDeductedInr: number; // 1% under Section 194S
  netBalanceTaxPayableInr: number;
  harshTaxRuleWarning: string;
}

export const CRYPTO_TDS_THRESHOLD_SPECIFIED = 50000; // ₹50,000 annual sell threshold
export const CRYPTO_TDS_THRESHOLD_NON_SPECIFIED = 10000;

/**
 * Calculates Indian VDA (Crypto / NFT) Taxes under Section 115BBH & Section 194S.
 * Key statutory rules:
 * 1. Flat 30% tax + 4% cess (31.2%).
 * 2. NO deduction other than acquisition cost.
 * 3. NO SET-OFF: Losses on one token CANNOT be offset against profits of another token!
 * 4. 1% TDS on sale proceeds under Section 194S.
 */
export function calculateCryptoTax(config: CryptoTaxConfig): CryptoTaxReport {
  const isSpecified = config.isSpecifiedPerson ?? true;
  const tdsThreshold = isSpecified ? CRYPTO_TDS_THRESHOLD_SPECIFIED : CRYPTO_TDS_THRESHOLD_NON_SPECIFIED;

  let totalSales = 0;
  let totalCost = 0;
  let totalProfits = 0;
  let totalLosses = 0;

  for (const trade of config.trades) {
    const sale = Math.max(0, trade.saleProceedsInr);
    const cost = Math.max(0, trade.costOfAcquisitionInr);
    totalSales += sale;
    totalCost += cost;

    const pnl = sale - cost;
    if (pnl > 0) {
      totalProfits += pnl;
    } else {
      totalLosses += Math.abs(pnl);
    }
  }

  // Under Section 115BBH, tax applies on EACH profitable trade with zero set-off for losses
  const taxableGains = totalProfits;
  const flatTax = Math.round(taxableGains * 0.312); // 30% + 4% cess

  // 1% TDS under Section 194S if total annual sales exceed threshold
  const totalTds = totalSales >= tdsThreshold ? Math.round(totalSales * 0.01) : 0;
  const balanceTax = Math.max(0, flatTax - totalTds);

  return {
    totalSaleProceedsInr: totalSales,
    totalCostOfAcquisitionInr: totalCost,
    profitableTradesGainsInr: totalProfits,
    lossMakingTradesLossInr: totalLosses,
    taxableGainsUnderSection115bbhInr: taxableGains,
    totalTaxPayableAt31_2PctInr: flatTax,
    total1PctTdsDeductedInr: totalTds,
    netBalanceTaxPayableInr: balanceTax,
    harshTaxRuleWarning:
      "Section 115BBH strictly prohibits offsetting crypto losses against crypto gains. You pay 31.2% tax on your gross profits even if your net portfolio is at a loss!",
  };
}

