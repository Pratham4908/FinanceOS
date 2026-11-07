/**
 * Feature 236: Sovereign Gold Bond (SGB) Premature Redemption 7th & 8th Year Fractional Yield Precision
 * Reference: Sovereign Gold Bond Scheme 2015-2024, Section 47(viic) of Income Tax Act 1961, IBJA Gold Fixing.
 */

export interface SgbMaturityYieldInput {
  initialIssuePricePerGram: number; // e.g. ₹3,114
  exitPricePerGram: number; // RBI notified IBJA 3-day average redemption price, e.g. ₹7,260
  holdingPeriodYears: number; // e.g. 5, 5.5, 6, 6.5, 7, 7.5, or 8 years
  quantityGrams: number;
  annualCouponRatePercent?: number; // 2.5% p.a.
  isIndividualResidentInvestor: boolean;
}

export interface SgbMaturityYieldResult {
  totalInitialInvestment: number;
  totalGrossRedemptionValue: number;
  grossCapitalGains: number;
  isRedemptionTaxFreeSection47viic: boolean;
  capitalGainsTaxPayable: number; // ₹0 under Section 47(viic) for individuals
  taxShieldSavingsAt12_5Pct: number;
  totalCouponsEarnedAcrossTenure: number;
  semiAnnualCouponsCount: number;
  totalNetRealizedWealth: number; // Principal + Gains + Coupons
  annualizedCagrPercent: number;
  absoluteReturnPercent: number;
  exitTenureClassification: "EARLY_RBI_EXIT_WINDOW" | "FINAL_8_YEAR_MATURITY";
  regulatoryGuidance: string;
}

export function calculateSgbExtendedMaturityYield(
  input: SgbMaturityYieldInput
): SgbMaturityYieldResult {
  const {
    initialIssuePricePerGram,
    exitPricePerGram,
    holdingPeriodYears,
    quantityGrams,
    annualCouponRatePercent = 2.5,
    isIndividualResidentInvestor,
  } = input;

  const totalCost = initialIssuePricePerGram * quantityGrams;
  const totalExit = exitPricePerGram * quantityGrams;
  const capitalGain = Math.max(0, totalExit - totalCost);

  // Section 47(viic): Any transfer of SGB issued by the RBI under the Sovereign Gold Bond Scheme, 2015
  // by way of redemption by an individual is NOT regarded as a transfer -> 100% Tax-Free!
  const isTaxFree = isIndividualResidentInvestor && holdingPeriodYears >= 5.0;
  const taxPayable = isTaxFree ? 0 : Math.round(capitalGain * 0.125);
  const taxSaved = isTaxFree ? Math.round(capitalGain * 0.125) : 0;

  // Coupon payouts occur semi-annually (twice a year)
  const semiAnnualPeriods = Math.floor(holdingPeriodYears * 2);
  const semiAnnualCouponAmount = (totalCost * (annualCouponRatePercent / 100)) / 2;
  const totalCouponsEarned = Math.round(semiAnnualCouponAmount * semiAnnualPeriods);

  const totalRealized = totalExit + totalCouponsEarned - taxPayable;
  const absoluteReturn = Number((((totalRealized - totalCost) / totalCost) * 100).toFixed(2));

  // CAGR calculation: (TotalRealized / TotalCost)^(1 / years) - 1
  const cagr =
    holdingPeriodYears > 0
      ? Number(((Math.pow(totalRealized / totalCost, 1 / holdingPeriodYears) - 1) * 100).toFixed(2))
      : 0;

  const classification =
    holdingPeriodYears >= 8.0 ? "FINAL_8_YEAR_MATURITY" : "EARLY_RBI_EXIT_WINDOW";

  return {
    totalInitialInvestment: totalCost,
    totalGrossRedemptionValue: totalExit,
    grossCapitalGains: capitalGain,
    isRedemptionTaxFreeSection47viic: isTaxFree,
    capitalGainsTaxPayable: taxPayable,
    taxShieldSavingsAt12_5Pct: taxSaved,
    totalCouponsEarnedAcrossTenure: totalCouponsEarned,
    semiAnnualCouponsCount: semiAnnualPeriods,
    totalNetRealizedWealth: totalRealized,
    annualizedCagrPercent: cagr,
    absoluteReturnPercent: absoluteReturn,
    exitTenureClassification: classification,
    regulatoryGuidance: isTaxFree
      ? `Sovereign Tax Shield: Redemption at ${holdingPeriodYears} years via RBI window yields 100% tax-free capital gains of ₹${capitalGain.toLocaleString()} under Section 47(viic). Total realized return is ${cagr}% CAGR across gold appreciation + semi-annual 2.5% sovereign coupons.`
      : "Non-individual entities or premature secondary market exits prior to 5-year RBI window do not qualify for Section 47(viic) complete exemption.",
  };
}

