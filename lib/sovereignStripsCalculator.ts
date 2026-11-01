export interface SovereignStripsInput {
  targetFaceValueInr: number; // Maturity redemption value e.g. ₹5,00,000
  tenorYears: number; // Duration to maturity e.g. 5, 10, or 15 years
  ytmAnnualPct?: number; // Market yield e.g. 7.15%
  taxSlabRatePct?: number; // e.g. 30%
}

export interface SovereignStripsReport {
  targetFaceValueInr: number;
  discountedPurchasePriceInr: number;
  totalDiscountGainInr: number; // Face Value - Purchase Price
  effectiveAnnualizedYieldPct: number;
  reinvestmentRisk: 'ZERO' | 'LOW' | 'HIGH';
  estimatedTaxPayableInr: number;
  postTaxMaturityInr: number;
  sovereignSecurity: string;
}

/**
 * Calculates purchase price, compounded zero-reinvestment maturity, and taxation
 * for RBI Sovereign STRIPS (Zero-Coupon Government Bonds via RBI Retail Direct).
 */
export function calculateSovereignStrips(input: SovereignStripsInput): SovereignStripsReport {
  const fv = Math.max(10000, input.targetFaceValueInr);
  const tenor = Math.max(0.5, input.tenorYears);
  const ytm = (input.ytmAnnualPct ?? 7.15) / 100;
  const slabRate = ((input.taxSlabRatePct ?? 30) / 100) * 1.04;

  // Zero-coupon price formula: P = FV / (1 + r)^t
  const price = Math.round(fv / Math.pow(1 + ytm, tenor));
  const discountGain = fv - price;

  // Under current IT rules for listed zero coupon bonds / deep discount bonds:
  // Taxed at slab rate or capital gain rate depending on classification
  const estimatedTax = Math.round(discountGain * slabRate);
  const postTaxMaturity = fv - estimatedTax;

  return {
    targetFaceValueInr: fv,
    discountedPurchasePriceInr: price,
    totalDiscountGainInr: discountGain,
    effectiveAnnualizedYieldPct: Number((ytm * 100).toFixed(2)),
    reinvestmentRisk: 'ZERO', // Inherent advantage of STRIPS!
    estimatedTaxPayableInr: estimatedTax,
    postTaxMaturityInr: postTaxMaturity,
    sovereignSecurity: 'Direct Central Government Sovereign Credit with ZERO credit and reinvestment risk.',
  };
}

