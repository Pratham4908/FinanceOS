/**
 * Feature 229: Sovereign Gold Bond (SGB) Joint Holding Primary vs Secondary Tax Shield
 * Reference: Sovereign Gold Bond Scheme Regulations, Section 47(viic) of Income Tax Act 1961, RBI Operational Guidelines.
 */

export interface SgbJointHoldingInput {
  totalGramsHeldJointly: number; // e.g. 4000 grams (4 kg)
  primaryApplicantInvestedSharePercent: number; // e.g. 50% or 100%
  secondaryApplicantInvestedSharePercent: number; // e.g. 50% or 0%
  annualCouponRatePercent?: number; // 2.5% p.a.
  goldIssuePricePerGram: number; // e.g. ₹5,000
  isRedeemedViaRbiWindow: boolean; // Section 47(viic) exemption
  primaryHolderTaxSlabPercent: number;
  secondaryHolderTaxSlabPercent: number;
}

export interface SgbJointHoldingResult {
  primaryHolderGramsAccountedUnderLimit: number; // 100% accounted against primary under RBI rules
  secondaryHolderGramsAccountedUnderLimit: number; // 0 grams accounted under secondary's separate 4kg quota!
  secondaryHolderRemainingIndividualQuotaGrams: number; // 4000g still available
  totalAnnualCouponIncome: number;
  primaryHolderCouponTaxableAmount: number;
  secondaryHolderCouponTaxableAmount: number;
  primaryHolderCouponTaxPayable: number;
  secondaryHolderCouponTaxPayable: number;
  capitalGainsExemptionStatus: "100%_TAX_FREE_SECTION_47_VIIC" | "TAXABLE_ON_EXCHANGE_SALE";
  rbiJointQuotaGuidance: string;
}

const INDIVIDUAL_MAX_ANNUAL_SGB_CAP_GRAMS = 4000; // 4 kg per FY

export function calculateSgbJointHoldingTaxAllocation(
  input: SgbJointHoldingInput
): SgbJointHoldingResult {
  const {
    totalGramsHeldJointly,
    primaryApplicantInvestedSharePercent,
    secondaryApplicantInvestedSharePercent,
    annualCouponRatePercent = 2.5,
    goldIssuePricePerGram,
    isRedeemedViaRbiWindow,
    primaryHolderTaxSlabPercent,
    secondaryHolderTaxSlabPercent,
  } = input;

  // RBI SGB Regulation: "In case of joint holding, the investment limit of 4 kg
  // will be applied to the first applicant only."
  const primaryAccounted = totalGramsHeldJointly;
  const secondaryAccounted = 0; // Does not consume secondary holder's limit!
  const secondaryAvailableQuota = INDIVIDUAL_MAX_ANNUAL_SGB_CAP_GRAMS - secondaryAccounted;

  const totalInvestmentCost = totalGramsHeldJointly * goldIssuePricePerGram;
  const totalAnnualCoupon = Math.round(
    totalInvestmentCost * (annualCouponRatePercent / 100)
  );

  // Interest allocation based on actual contribution ratio or 100% primary by default
  const primaryCoupon = Math.round(
    totalAnnualCoupon * (primaryApplicantInvestedSharePercent / 100)
  );
  const secondaryCoupon = totalAnnualCoupon - primaryCoupon;

  const primaryTax = Math.round(
    primaryCoupon * ((primaryHolderTaxSlabPercent * 1.04) / 100)
  );
  const secondaryTax = Math.round(
    secondaryCoupon * ((secondaryHolderTaxSlabPercent * 1.04) / 100)
  );

  return {
    primaryHolderGramsAccountedUnderLimit: primaryAccounted,
    secondaryHolderGramsAccountedUnderLimit: secondaryAccounted,
    secondaryHolderRemainingIndividualQuotaGrams: secondaryAvailableQuota,
    totalAnnualCouponIncome: totalAnnualCoupon,
    primaryHolderCouponTaxableAmount: primaryCoupon,
    secondaryHolderCouponTaxableAmount: secondaryCoupon,
    primaryHolderCouponTaxPayable: primaryTax,
    secondaryHolderCouponTaxPayable: secondaryTax,
    capitalGainsExemptionStatus: isRedeemedViaRbiWindow
      ? "100%_TAX_FREE_SECTION_47_VIIC"
      : "TAXABLE_ON_EXCHANGE_SALE",
    rbiJointQuotaGuidance: `RBI Joint Rule: The entire ${totalGramsHeldJointly}g quota applies ONLY to the 1st applicant. Secondary holder maintains full ${secondaryAvailableQuota}g separate limit intact! Redemptions through RBI are 100% tax-free under Section 47(viic) for both holders.`,
  };
}

