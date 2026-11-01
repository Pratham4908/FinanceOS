export interface SgrbYieldInput {
  targetFaceValueInr: number; // e.g. ₹5,00,000 (multiples of ₹10,000)
  couponRatePct?: number; // e.g. 7.23% semi-annual
  prevailingMarketCleanPricePct?: number; // e.g. 100.25 (as % of face value)
  daysSinceLastCouponPayment?: number; // 0 to 182 days
  comparableVanillaGsecYieldPct?: number; // e.g. 7.28%
}

export interface SgrbYieldReport {
  targetFaceValueInr: number;
  couponRatePct: number;
  cleanPricePayableInr: number;
  accruedCouponInterestInr: number;
  dirtyPricePayableInr: number; // Clean + Accrued
  semiAnnualCouponPaymentInr: number;
  yieldToMaturityPct: number;
  comparableGsecYieldPct: number;
  greeniumSpreadBps: number; // Difference in bps (e.g. 5 bps)
  sovereignSecurityRating: string;
  greenProjectAllocationNote: string;
}

export const SGRB_ANNUAL_DAYS = 365;

/**
 * Models RBI Sovereign Green Bonds (SGrBs) secondary market pricing,
 * accrued coupon interest, Greenium yield spread vs vanilla G-Secs, and ESG allocation.
 */
export function calculateSgrbSecondaryYield(input: SgrbYieldInput): SgrbYieldReport {
  const fv = Math.max(10000, input.targetFaceValueInr);
  const coupon = input.couponRatePct ?? 7.23;
  const cleanPct = input.prevailingMarketCleanPricePct ?? 100.25;
  const days = Math.min(182, Math.max(0, input.daysSinceLastCouponPayment ?? 60));
  const gsecYield = input.comparableVanillaGsecYieldPct ?? 7.28;

  const cleanPrice = Math.round(fv * (cleanPct / 100));
  const accrued = Math.round(fv * (coupon / 100) * (days / SGRB_ANNUAL_DAYS));
  const dirtyPrice = cleanPrice + accrued;
  const semiAnnualPayout = Math.round(fv * (coupon / 100) * 0.5);

  // YTM approximation: Coupon / Clean Price %
  const ytm = Number(((coupon / (cleanPct / 100))).toFixed(3));
  const greeniumBps = Math.round((gsecYield - ytm) * 100);

  return {
    targetFaceValueInr: fv,
    couponRatePct: coupon,
    cleanPricePayableInr: cleanPrice,
    accruedCouponInterestInr: accrued,
    dirtyPricePayableInr: dirtyPrice,
    semiAnnualCouponPaymentInr: semiAnnualPayout,
    yieldToMaturityPct: ytm,
    comparableGsecYieldPct: gsecYield,
    greeniumSpreadBps: greeniumBps,
    sovereignSecurityRating: 'Sovereign Guarantee by Republic of India with zero credit risk.',
    greenProjectAllocationNote: 'Proceeds ring-fenced by Ministry of Finance for solar/wind energy, green hydrogen, and metro transport infrastructure.',
  };
}
