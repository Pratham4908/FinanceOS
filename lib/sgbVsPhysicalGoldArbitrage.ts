/**
 * Feature 240: Sovereign Gold Bond (SGB) Secondary Market Capital Gains vs Physical Gold Sovereign Tax Arbitrage Engine
 * Reference: Finance (No. 2) Act 2024 Section 2(42A), Section 112, GST Act, IBJA Spot Prices.
 */

export interface GoldArbitrageInput {
  goldInvestmentAmount: number; // e.g. ₹5,00,000
  holdingPeriodMonths: number; // e.g. 24 months
  expectedGoldAnnualAppreciationPercent?: number; // e.g. 10% p.a.
  physicalGoldMakingChargesPercent?: number; // e.g. 4%
  investorIncomeTaxSlabPercent?: number; // e.g. 30%
}

export interface GoldArbitrageResult {
  // SGB Secondary Market Economics
  sgbHoldingPeriodMonths: number;
  sgbIsLongTerm: boolean; // > 12 months
  sgbTaxRatePercent: number; // 12.5% LTCG or slab STCG
  sgbGrossCouponsEarned: number; // +2.5% p.a.
  sgbGstPaid: number; // ₹0
  sgbNetFinalWealth: number;

  // Physical Gold Economics
  physicalHoldingPeriodMonths: number;
  physicalIsLongTerm: boolean; // > 24 months
  physicalTaxRatePercent: number; // 12.5% LTCG or slab STCG
  physicalGstPaid: number; // 3% upfront
  physicalMakingChargesCost: number; // e.g. 4%
  physicalNetFinalWealth: number;

  // Arbitrage / Delta
  netSgbWealthSurplusAmount: number; // Additional money in hand by choosing SGB
  sgbAlphaReturnPercent: number; // Extra percentage return
  arbitrageRecommendation: string;
}

export function calculateSgbVsPhysicalGoldArbitrage(
  input: GoldArbitrageInput
): GoldArbitrageResult {
  const {
    goldInvestmentAmount,
    holdingPeriodMonths,
    expectedGoldAnnualAppreciationPercent = 10.0,
    physicalGoldMakingChargesPercent = 4.0,
    investorIncomeTaxSlabPercent = 30.0,
  } = input;

  const years = holdingPeriodMonths / 12;
  const growthMultiplier = Math.pow(1 + expectedGoldAnnualAppreciationPercent / 100, years);

  // --- SGB ROUTE ---
  // 1. Zero GST, zero making charges. Full amount invested in gold grams.
  const sgbIsLongTerm = holdingPeriodMonths > 12; // 12 months post-2024
  const sgbTaxRate = sgbIsLongTerm ? 12.5 : Number((investorIncomeTaxSlabPercent * 1.04).toFixed(2));

  const sgbGrossValue = goldInvestmentAmount * growthMultiplier;
  const sgbCapitalGain = Math.max(0, sgbGrossValue - goldInvestmentAmount);
  const sgbTax = Math.round((sgbCapitalGain * sgbTaxRate) / 100);

  // 2.5% p.a. coupon on face value:
  const sgbCoupons = Math.round(goldInvestmentAmount * 0.025 * years);
  const sgbCouponTax = Math.round(sgbCoupons * ((investorIncomeTaxSlabPercent * 1.04) / 100));
  const sgbNetCoupons = sgbCoupons - sgbCouponTax;

  const sgbNetWealth = Math.round(sgbGrossValue - sgbTax + sgbNetCoupons);

  // --- PHYSICAL GOLD ROUTE ---
  // 3% GST + making charges deducted from invested capital
  const gstRate = 0.03;
  const makingRate = physicalGoldMakingChargesPercent / 100;
  const totalFriction = gstRate + makingRate;

  // Money actually entering gold weight:
  const effectivePhysicalGoldCapital = goldInvestmentAmount / (1 + totalFriction);
  const gstPaid = Math.round(effectivePhysicalGoldCapital * gstRate);
  const makingCost = Math.round(effectivePhysicalGoldCapital * makingRate);

  const physicalIsLongTerm = holdingPeriodMonths > 24; // 24 months post-2024 for unlisted physical gold
  const physicalTaxRate = physicalIsLongTerm
    ? 12.5
    : Number((investorIncomeTaxSlabPercent * 1.04).toFixed(2));

  const physicalGrossValue = effectivePhysicalGoldCapital * growthMultiplier;
  const physicalGain = Math.max(0, physicalGrossValue - effectivePhysicalGoldCapital);
  const physicalTax = Math.round(physicalGain * (physicalTaxRate / 100));

  const physicalNetWealth = Math.round(physicalGrossValue - physicalTax);

  const surplus = sgbNetWealth - physicalNetWealth;
  const alphaPct = Number((((sgbNetWealth - physicalNetWealth) / goldInvestmentAmount) * 100).toFixed(2));

  return {
    sgbHoldingPeriodMonths: holdingPeriodMonths,
    sgbIsLongTerm,
    sgbTaxRatePercent: sgbTaxRate,
    sgbGrossCouponsEarned: sgbCoupons,
    sgbGstPaid: 0,
    sgbNetFinalWealth: sgbNetWealth,

    physicalHoldingPeriodMonths: holdingPeriodMonths,
    physicalIsLongTerm,
    physicalTaxRatePercent: physicalTaxRate,
    physicalGstPaid: gstPaid,
    physicalMakingChargesCost: makingCost,
    physicalNetFinalWealth: physicalNetWealth,

    netSgbWealthSurplusAmount: surplus,
    sgbAlphaReturnPercent: alphaPct,
    arbitrageRecommendation: `SGB Arbitrage Advantage: SGB delivers +₹${surplus.toLocaleString()} (+${alphaPct}% alpha) over physical gold! Factors: 0% GST (saves ₹${gstPaid.toLocaleString()}), 0% making charges (saves ₹${makingCost.toLocaleString()}), 12M faster LTCG threshold (vs 24M physical), and +₹${sgbNetCoupons.toLocaleString()} post-tax sovereign coupons.`,
  };
}

