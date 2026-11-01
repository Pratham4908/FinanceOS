export interface SgbTrancheMarketData {
  symbol: string; // e.g. "SGBNOV28"
  issuePricePerGramInr: number; // e.g. ₹5,200
  currentMarketTradingPriceInr: number; // e.g. ₹7,200
  physicalGoldSpotPricePerGramInr: number; // e.g. ₹7,700
  maturityDate: string; // e.g. "2028-11-20"
  remainingYearsToMaturity: number; // e.g. 2.0 years
}

export interface SgbSecondaryArbitrageReport {
  symbol: string;
  tradingPriceInr: number;
  physicalSpotPriceInr: number;
  discountVsSpotInr: number;
  discountVsSpotPct: number;
  annualCouponInr: number; // 2.5% of issuePrice
  effectiveCouponYieldOnPricePct: number; // annualCoupon / tradingPrice
  annualizedYtmPct: number; // coupon yield + capital gain to spot over remaining years
  tenGramArbitrageSavingsInr: number; // savings on buying 10g via SGB vs gold shop
  isLucrativeArbitrage: boolean;
}

/**
 * Calculates SGB Secondary Market Discount, Effective Coupon Yield & Yield-to-Maturity (YTM).
 */
export function calculateSgbSecondaryArbitrage(data: SgbTrancheMarketData): SgbSecondaryArbitrageReport {
  const tradingPrice = Math.max(1, data.currentMarketTradingPriceInr);
  const spotPrice = Math.max(1, data.physicalGoldSpotPricePerGramInr);
  const years = Math.max(0.1, data.remainingYearsToMaturity);
  const issuePrice = Math.max(1, data.issuePricePerGramInr);

  const discountInr = Math.max(0, spotPrice - tradingPrice);
  const discountPct = Number(((discountInr / spotPrice) * 100).toFixed(2));

  // Annual coupon = 2.50% of Issue Price paid semi-annually
  const annualCoupon = Math.round(issuePrice * 0.025);
  const effectiveCouponYield = Number(((annualCoupon / tradingPrice) * 100).toFixed(2));

  // Capital appreciation to spot per year = ((spot - trading) / trading) / years
  const capitalGainAnnualPct = ((spotPrice - tradingPrice) / tradingPrice / years) * 100;
  const ytmPct = Number((effectiveCouponYield + capitalGainAnnualPct).toFixed(2));

  const tenGramSavings = Math.round(discountInr * 10);
  const isLucrative = discountPct >= 3.0;

  return {
    symbol: data.symbol,
    tradingPriceInr: tradingPrice,
    physicalSpotPriceInr: spotPrice,
    discountVsSpotInr: discountInr,
    discountVsSpotPct: discountPct,
    annualCouponInr: annualCoupon,
    effectiveCouponYieldOnPricePct: effectiveCouponYield,
    annualizedYtmPct: ytmPct,
    tenGramArbitrageSavingsInr: tenGramSavings,
    isLucrativeArbitrage: isLucrative,
  };
}

