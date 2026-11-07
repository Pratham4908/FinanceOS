/**
 * Feature 293: SGB Sovereign Guarantee vs Inflation Indexation & RBI Secondary Market Discount Engine
 * 
 * Statutory & Market Framework:
 * - Sovereign Gold Bonds (SGB) issued by RBI on behalf of the Government of India.
 * - Key Sovereign Features:
 *   - 2.50% per annum semi-annual coupon guaranteed by Government of India.
 *   - Sovereign guarantee on redemption value pegged to simple average of closing price of 999 purity gold (IBJA).
 * - Secondary Market Discount Phenomenon:
 *   - Listed SGB tranches on NSE/BSE frequently trade at discounts (2% to 7%) to spot gold prices due to retail liquidity discounts.
 * - Tax Treatment Differences (Crucial Arbitrage Asymmetry):
 *   - Redemption with RBI (at 8-year maturity or 5th, 6th, 7th year RBI buyback window):
 *     100% EXEMPT from capital gains tax under Section 47(viic) of the Income Tax Act for Individuals!
 *   - Secondary Market Sale:
 *     If sold on exchange before maturity, capital gains tax under Section 112 applies (post Budget 2024: 12.5% LTCG without indexation if held > 12 months for listed bonds; STCG at slab rate if <= 12 months).
 *   - Secondary Market Purchase held until RBI maturity:
 *     Section 47(viic) exempts capital gains arising from redemption of SGBs by an individual, even if bought from secondary market!
 * - Arbitrage Calculation:
 *   - Discount to Spot Gold % = ((Spot Gold Price - SGB Market Price) / Spot Gold Price) * 100
 *   - Total Yield = 2.5% Coupon + Discount Unwinding Gain + Expected Gold Appreciation.
 */

export interface SgbArbitrageInput {
  currentSpotGoldPricePerGram: number; // e.g. ₹7,500
  sgbSecondaryMarketPricePerGram: number; // e.g. ₹7,100
  remainingTenureYears: number; // e.g. 3 years
  expectedAnnualGoldAppreciationPercent?: number; // e.g. 8%
  heldUntilRbiRedemption: boolean;
}

export interface SgbArbitrageResult {
  spotGoldPricePerGram: number;
  sgbMarketPricePerGram: number;
  discountPerGram: number;
  discountPercentage: number;
  annualCouponPayoutPerGram: number;
  totalCouponOverTenurePerGram: number;
  expectedRedemptionPricePerGram: number;
  totalEstimatedReturnPerGram: number;
  annualizedIrrPercent: number;
  isRedemptionTaxExemptUnder47viic: boolean;
  taxImplicationSummary: string;
  recommendations: string[];
}

export const SGB_ANNUAL_COUPON_RATE = 2.5; // 2.50% on issue price

export function calculateSgbSecondaryDiscountArbitrage(
  input: SgbArbitrageInput
): SgbArbitrageResult {
  const spot = Math.max(1, input.currentSpotGoldPricePerGram);
  const sgbPrice = Math.max(1, input.sgbSecondaryMarketPricePerGram);
  const tenure = Math.max(0.5, input.remainingTenureYears);
  const goldGrowthRate =
    input.expectedAnnualGoldAppreciationPercent !== undefined
      ? input.expectedAnnualGoldAppreciationPercent
      : 8.0;

  const discountPerGram = spot - sgbPrice;
  const discountPercentage = Math.round(((spot - sgbPrice) / spot) * 10000) / 100;

  // Coupon is 2.5% p.a. of issue price (typically proximate to spot price at issue, conservatively modeled on sgbPrice)
  const annualCouponPayout = Math.round((sgbPrice * (SGB_ANNUAL_COUPON_RATE / 100)) * 100) / 100;
  const totalCouponOverTenure = Math.round(annualCouponPayout * tenure);

  // Projected gold price at redemption
  const projectedGoldRedemptionPrice = Math.round(
    spot * Math.pow(1 + goldGrowthRate / 100, tenure)
  );

  const totalEstimatedReturn =
    projectedGoldRedemptionPrice + totalCouponOverTenure - sgbPrice;

  // Annualized return (IRR approximation)
  const totalMultiplier = (projectedGoldRedemptionPrice + totalCouponOverTenure) / sgbPrice;
  const annualizedIrr =
    Math.round((Math.pow(totalMultiplier, 1 / tenure) - 1) * 10000) / 100;

  const isTaxExempt = input.heldUntilRbiRedemption;
  const taxSummary = isTaxExempt
    ? "Section 47(viic) Exemption: Redemption with RBI at maturity is 100% TAX-FREE for individual investors even when acquired via secondary exchange!"
    : "Secondary Market Sale before RBI redemption: Subject to Section 112 LTCG @ 12.5% without indexation (if held > 12 months) or slab rates (STCG).";

  const recommendations: string[] = [];
  if (discountPercentage > 0) {
    recommendations.push(
      `Secondary market trading at ${discountPercentage}% discount to spot gold (₹${discountPerGram.toLocaleString(
        "en-IN"
      )}/gm arbitrage). Buying SGB yields gold upside + 2.5% coupon + discount unwinding.`
    );
  } else {
    recommendations.push(
      "Secondary market SGB is trading at par or premium to spot gold. Wait for market liquidity dip."
    );
  }

  if (isTaxExempt) {
    recommendations.push(
      "Hold until final RBI redemption to secure completely tax-exempt capital gains under Section 47(viic)."
    );
  }

  return {
    spotGoldPricePerGram: spot,
    sgbMarketPricePerGram: sgbPrice,
    discountPerGram,
    discountPercentage,
    annualCouponPayoutPerGram: annualCouponPayout,
    totalCouponOverTenurePerGram: totalCouponOverTenure,
    expectedRedemptionPricePerGram: projectedGoldRedemptionPrice,
    totalEstimatedReturnPerGram: totalEstimatedReturn,
    annualizedIrrPercent: annualizedIrr,
    isRedemptionTaxExemptUnder47viic: isTaxExempt,
    taxImplicationSummary: taxSummary,
    recommendations,
  };
}

