/**
 * Feature 299: Section 54EC vs Section 54 Capital Gains Reinvestment Comparison Engine
 * 
 * Statutory Income Tax Act Comparison:
 * 1) Section 54 (Residential Property Reinvestment):
 *    - Qualifying Asset Sold: Long-Term Residential House Property only.
 *    - Reinvestment Asset: 1 Residential House Property in India (or 2 if LTCG <= ₹2 Crores, once in lifetime).
 *    - Maximum Statutory Cap: ₹10 Crores (amended by Finance Act 2023).
 *    - Time Window: Purchase within 1 year before or 2 years after date of transfer, or construct within 3 years.
 *    - Lock-in: 3 years from acquisition date.
 *    - Ongoing Yield: Rental income (taxed under house property) + real estate capital appreciation.
 * 
 * 2) Section 54EC (Capital Gain Infrastructure Bonds):
 *    - Qualifying Asset Sold: Long-Term Capital Asset being land or building or both (commercial, industrial, residential, or land).
 *    - Reinvestment Asset: Specified bonds (REC, PFC, NHAI, IRFC).
 *    - Maximum Statutory Cap: ₹50,00,000 (₹50 Lakhs) across the financial year of transfer and subsequent financial year!
 *    - Time Window: 6 months strictly from the date of transfer.
 *    - Lock-in: 5 years (amended from 3 years by Finance Act 2018).
 *    - Ongoing Yield: 5.25% p.a. fixed coupon, paid annually (100% taxable under 'Income from Other Sources').
 *    - Principal: 100% sovereign-backed redemption at par after 5 years.
 */

export interface CapitalGainComparisonInput {
  longTermCapitalGainAmount: number;
  transferredAssetType: "RESIDENTIAL_HOUSE" | "LAND_OR_COMMERCIAL_BUILDING";
  taxSlabRatePercent: number; // e.g. 20% or 12.5% LTCG post Budget 2024
}

export interface SectionComparisonProfile {
  sectionName: string;
  isAssetEligible: boolean;
  maxExemptionAllowed: number;
  taxSavedAtMarginalRate: number;
  lockInPeriodYears: number;
  investmentWindowDescription: string;
  reinvestmentAssetType: string;
  expectedAnnualYieldPercent: number;
  yieldTaxability: string;
  liquidityScore: "ZERO_LOCKIN_5YR" | "LOW_3YR_LOCKIN";
  advantages: string[];
  limitations: string[];
}

export interface CapitalGainComparisonResult {
  totalCapitalGain: number;
  section54Profile: SectionComparisonProfile;
  section54ecProfile: SectionComparisonProfile;
  optimalStrategyRecommendation: string;
}

export const SEC_54_CAP = 100000000; // ₹10 Crores
export const SEC_54EC_CAP = 5000000; // ₹50 Lakhs
export const SEC_54EC_COUPON_RATE = 5.25; // 5.25% p.a.

export function compareSection54Vs54ec(input: CapitalGainComparisonInput): CapitalGainComparisonResult {
  const { longTermCapitalGainAmount, transferredAssetType, taxSlabRatePercent } = input;
  const gain = Math.max(0, longTermCapitalGainAmount);
  const taxRate = Math.max(0, taxSlabRatePercent) * 1.04; // including 4% cess

  // Section 54 Analysis
  const is54Eligible = transferredAssetType === "RESIDENTIAL_HOUSE";
  const sec54MaxExempt = is54Eligible ? Math.min(gain, SEC_54_CAP) : 0;
  const sec54TaxSaved = Math.round((sec54MaxExempt * taxRate) / 100);

  const section54Profile: SectionComparisonProfile = {
    sectionName: "Section 54 (Residential House)",
    isAssetEligible: is54Eligible,
    maxExemptionAllowed: sec54MaxExempt,
    taxSavedAtMarginalRate: sec54TaxSaved,
    lockInPeriodYears: 3,
    investmentWindowDescription: "Buy within 1 yr before / 2 yrs after, or construct within 3 yrs",
    reinvestmentAssetType: "Residential House Property in India",
    expectedAnnualYieldPercent: 3.0, // conservative rental yield
    yieldTaxability: "Rental income taxable under House Property (with 30% std deduction)",
    liquidityScore: "LOW_3YR_LOCKIN",
    advantages: [
      "High ₹10 Crore statutory cap (Budget 2023).",
      "Shorter lock-in of only 3 years (vs 5 years for bonds).",
      "Capital appreciation potential on real estate property.",
      "Option to buy 2 houses if LTCG <= ₹2 Crores (once in lifetime).",
    ],
    limitations: [
      "Only applicable to sale of residential property (not land or commercial buildings).",
      "High illiquidity and transaction costs (stamp duty, registration).",
    ],
  };

  // Section 54EC Analysis
  // Eligible for land or building (both residential and commercial)
  const is54ecEligible = true;
  const sec54ecMaxExempt = Math.min(gain, SEC_54EC_CAP);
  const sec54ecTaxSaved = Math.round((sec54ecMaxExempt * taxRate) / 100);

  const section54ecProfile: SectionComparisonProfile = {
    sectionName: "Section 54EC (Infrastructure Bonds)",
    isAssetEligible: is54ecEligible,
    maxExemptionAllowed: sec54ecMaxExempt,
    taxSavedAtMarginalRate: sec54ecTaxSaved,
    lockInPeriodYears: 5,
    investmentWindowDescription: "Strictly within 6 months from date of transfer",
    reinvestmentAssetType: "Bonds of REC, PFC, NHAI, or IRFC",
    expectedAnnualYieldPercent: SEC_54EC_COUPON_RATE,
    yieldTaxability: "Coupon (5.25%) is 100% taxable annually under 'Income from Other Sources'",
    liquidityScore: "ZERO_LOCKIN_5YR",
    advantages: [
      "Applicable to ANY land or building (commercial, residential, or vacant plots).",
      "Zero hassle: Sovereign AAA-rated bonds without maintenance or property disputes.",
      "Capital guaranteed: 100% principal refunded by Government entities after 5 years.",
    ],
    limitations: [
      "Strict statutory ceiling of ₹50 Lakhs across current and subsequent FY.",
      "5-Year total lock-in with zero premature exit or loan pledging permitted.",
      "5.25% coupon rate is modest and fully taxable at slab rates.",
    ],
  };

  let optimalRecommendation = "";
  if (transferredAssetType === "LAND_OR_COMMERCIAL_BUILDING") {
    optimalRecommendation =
      "Section 54EC is your only choice here (up to ₹50L cap) since Section 54 is strictly restricted to residential house sales.";
  } else if (gain <= SEC_54EC_CAP) {
    optimalRecommendation =
      "For gains <= ₹50 Lakhs, Section 54EC bonds offer effortless zero-maintenance compliance, while Section 54 offers real estate wealth growth with 3-year lock-in.";
  } else {
    optimalRecommendation = `For large gains (₹${gain.toLocaleString(
      "en-IN"
    )}), Section 54 shelters up to ₹10 Crores. You can also deploy ₹50L into 54EC bonds and the balance into Section 54 house property!`;
  }

  return {
    totalCapitalGain: gain,
    section54Profile,
    section54ecProfile,
    optimalStrategyRecommendation: optimalRecommendation,
  };
}

