/**
 * Feature 210: Sovereign Gold Bond (SGB) Clean vs Dirty Price Accrued Coupon Exchange Yield
 * Reference: NSE/BSE Sovereign Gold Bond Trading Conventions & RBI SGB Guidelines.
 */

export interface SgbCleanDirtyPriceInput {
  unitsGrams: number;
  issuePricePerGram: number; // e.g. ₹4,777
  exchangeCleanPricePerGram: number; // Quoted market price excluding accrued interest (e.g. ₹7,500)
  daysSinceLastSemiAnnualCoupon: number; // Between 0 and 182.5 days
  prevailingIbjaSpotGoldPrice: number; // e.g. ₹7,650
  couponRatePercent?: number; // 2.5% p.a.
}

export interface SgbCleanDirtyPriceResult {
  unitsGrams: number;
  cleanPricePerGram: number;
  accruedInterestPerGram: number;
  dirtyPricePerGram: number;
  totalCleanConsideration: number;
  totalAccruedInterestPayableToSeller: number;
  totalDirtySettlementAmount: number;
  nextCouponFullPayoutToBuyer: number;
  discountOrPremiumToIbjaSpotPercent: number; // Market discount vs physical spot gold
  arbitrageAdvisory: string;
}

export function calculateSgbCleanDirtyPrice(
  input: SgbCleanDirtyPriceInput
): SgbCleanDirtyPriceResult {
  const {
    unitsGrams,
    issuePricePerGram,
    exchangeCleanPricePerGram,
    daysSinceLastSemiAnnualCoupon,
    prevailingIbjaSpotGoldPrice,
    couponRatePercent = 2.5,
  } = input;

  // Accrued interest formula: Issue Price * (Coupon % / 100) * (Days / 365)
  // SGB coupon is calculated strictly on the original ISSUE PRICE, not market price!
  const accruedIntPerGram = Number(
    (issuePricePerGram * (couponRatePercent / 100) * (daysSinceLastSemiAnnualCoupon / 365)).toFixed(2)
  );

  const dirtyPricePerGram = Number((exchangeCleanPricePerGram + accruedIntPerGram).toFixed(2));

  const totalClean = Math.round(unitsGrams * exchangeCleanPricePerGram);
  const totalAccrued = Math.round(unitsGrams * accruedIntPerGram);
  const totalDirty = Math.round(unitsGrams * dirtyPricePerGram);

  // Next full semi-annual coupon (6 months = 0.5 year) that the buyer will receive from RBI
  const nextSemiAnnualCoupon = Math.round(unitsGrams * issuePricePerGram * (couponRatePercent / 100) * 0.5);

  // Discount/Premium of clean price vs IBJA spot price:
  // (Clean Price - Spot Price) / Spot Price * 100
  const discountOrPremiumPct = Number(
    (((exchangeCleanPricePerGram - prevailingIbjaSpotGoldPrice) / prevailingIbjaSpotGoldPrice) * 100).toFixed(2)
  );

  return {
    unitsGrams,
    cleanPricePerGram: exchangeCleanPricePerGram,
    accruedInterestPerGram: accruedIntPerGram,
    dirtyPricePerGram,
    totalCleanConsideration: totalClean,
    totalAccruedInterestPayableToSeller: totalAccrued,
    totalDirtySettlementAmount: totalDirty,
    nextCouponFullPayoutToBuyer: nextSemiAnnualCoupon,
    discountOrPremiumToIbjaSpotPercent: discountOrPremiumPct,
    arbitrageAdvisory:
      discountOrPremiumPct < 0
        ? `Arbitrage Opportunity: Secondary market trading at ${Math.abs(discountOrPremiumPct)}% DISCOUNT to spot gold! Buyer acquires gold cheaper than IBJA spot + receives upcoming full coupon of ₹${nextSemiAnnualCoupon.toLocaleString()}.`
        : `Trading at a premium of +${discountOrPremiumPct}% to physical gold. Dirty settlement includes ₹${totalAccrued.toLocaleString()} accrued interest to seller.`,
  };
}

