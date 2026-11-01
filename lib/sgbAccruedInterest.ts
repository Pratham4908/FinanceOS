export interface SgbAccruedInterestInput {
  numberOfUnitsGrams: number; // e.g. 50 grams
  cleanQuotedPricePerGramInr: number; // e.g. ₹7,200
  originalIssuePricePerGramInr: number; // e.g. ₹5,000 (Coupon is 2.50% p.a. on issue price)
  daysElapsedSinceLastCoupon: number; // 0 to 182 days (semi-annual coupon)
  annualCouponRatePct?: number; // 2.50% standard RBI SGB rate
  investorTaxSlabPct?: number; // e.g. 30%
}

export interface SgbAccruedInterestReport {
  numberOfUnitsGrams: number;
  cleanTotalPriceInr: number; // Clean Price * Grams
  accruedInterestPerGramInr: number; // 2.5% * IssuePrice * (Days / 365)
  totalAccruedInterestInr: number;
  dirtyTotalPriceInr: number; // Clean Total + Accrued Interest Total
  couponTaxPayableInr: number; // Accrued interest is taxable under Income from Other Sources
  taxTreatmentAdvisory: string;
}

export const SGB_STANDARD_COUPON_PCT = 2.50;

/**
 * Calculates dirty price, accrued coupon interest, and settlement cashflow for
 * secondary market trading of Sovereign Gold Bonds (SGBs) on NSE / BSE.
 */
export function calculateSgbAccruedInterest(input: SgbAccruedInterestInput): SgbAccruedInterestReport {
  const units = Math.max(1, input.numberOfUnitsGrams);
  const cleanPrice = Math.max(0, input.cleanQuotedPricePerGramInr);
  const issuePrice = Math.max(0, input.originalIssuePricePerGramInr);
  const days = Math.min(182.5, Math.max(0, input.daysElapsedSinceLastCoupon));
  const couponPct = input.annualCouponRatePct ?? SGB_STANDARD_COUPON_PCT;
  const slabRate = ((input.investorTaxSlabPct ?? 30) / 100) * 1.04;

  const cleanTotal = Math.round(units * cleanPrice);

  // Accrued interest per gram = Issue Price * (Coupon / 100) * (days / 365)
  const accruedPerGram = Number(((issuePrice * (couponPct / 100) * days) / 365).toFixed(2));
  const totalAccrued = Math.round(accruedPerGram * units);

  const dirtyTotal = cleanTotal + totalAccrued;
  const couponTax = Math.round(totalAccrued * slabRate);

  return {
    numberOfUnitsGrams: units,
    cleanTotalPriceInr: cleanTotal,
    accruedInterestPerGramInr: accruedPerGram,
    totalAccruedInterestInr: totalAccrued,
    dirtyTotalPriceInr: dirtyTotal,
    couponTaxPayableInr: couponTax,
    taxTreatmentAdvisory:
      'Settlement is on Dirty Price (Clean + Accrued Interest). Buyer pays accrued interest to seller. Seller reports accrued coupon as Income from Other Sources taxed at slab rate.',
  };
}

