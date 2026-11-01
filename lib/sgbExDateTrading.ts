export interface SgbExDateInput {
  trancheIssueFaceValueInr: number; // e.g. ₹5,000 per gram
  marketCleanPriceInr: number; // Current trading price on NSE/BSE (e.g. ₹7,150)
  daysElapsedSinceLastCoupon: number; // 0 to 182 days
  numberOfGrams: number; // e.g. 100 grams
  isPurchasedCumInterest: boolean; // True if before ex-dividend record date
}

export interface SgbExDateReport {
  trancheFaceValueInr: number;
  marketCleanPriceInr: number;
  accruedInterestPerGramInr: number;
  dirtyPricePerGramInr: number; // Clean price + Accrued interest
  totalTradeCleanValueInr: number;
  totalAccruedInterestInr: number;
  totalSettlementDirtyValueInr: number;
  upcomingSemiAnnualCouponPerGramInr: number; // 1.25% of face value
  eligibleForUpcomingCouponPayout: boolean;
  tradingGuidance: string;
}

export const SGB_ANNUAL_COUPON_RATE_PCT = 2.50;
export const SGB_SEMI_ANNUAL_COUPON_RATE_PCT = 1.25;

/**
 * Calculates Sovereign Gold Bond (SGB) secondary market accrued coupon interest,
 * dirty price vs clean price, and ex-date dividend entitlement.
 */
export function calculateSgbExDateTrading(input: SgbExDateInput): SgbExDateReport {
  const fv = Math.max(1000, input.trancheIssueFaceValueInr);
  const cleanPrice = Math.max(1000, input.marketCleanPriceInr);
  const days = Math.min(182, Math.max(0, input.daysElapsedSinceLastCoupon));
  const grams = Math.max(1, input.numberOfGrams);
  const isCum = input.isPurchasedCumInterest;

  // Accrued interest per gram
  const accruedPerGram = Number((fv * (SGB_ANNUAL_COUPON_RATE_PCT / 100) * (days / 365)).toFixed(2));
  const dirtyPrice = Number((cleanPrice + accruedPerGram).toFixed(2));

  const totalClean = Math.round(cleanPrice * grams);
  const totalAccrued = Math.round(accruedPerGram * grams);
  const totalDirty = Math.round(dirtyPrice * grams);

  const semiAnnualCoupon = Math.round(fv * (SGB_SEMI_ANNUAL_COUPON_RATE_PCT / 100));

  let guidance = "";
  if (isCum) {
    guidance = `CUM-INTEREST: Bought before ex-date. You will receive the FULL semi-annual coupon of ₹${(semiAnnualCoupon * grams).toLocaleString('en-IN')} (₹${semiAnnualCoupon}/g) on the upcoming interest payout date.`;
  } else {
    guidance = `EX-INTEREST: Bought on/after ex-date. Upcoming coupon belongs to the prior seller. Clean price reflects the ex-dividend discount.`;
  }

  return {
    trancheFaceValueInr: fv,
    marketCleanPriceInr: cleanPrice,
    accruedInterestPerGramInr: accruedPerGram,
    dirtyPricePerGramInr: dirtyPrice,
    totalTradeCleanValueInr: totalClean,
    totalAccruedInterestInr: totalAccrued,
    totalSettlementDirtyValueInr: totalDirty,
    upcomingSemiAnnualCouponPerGramInr: semiAnnualCoupon,
    eligibleForUpcomingCouponPayout: isCum,
    tradingGuidance: guidance,
  };
}
