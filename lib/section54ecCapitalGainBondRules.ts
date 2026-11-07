/**
 * Feature 276: Section 54EC Capital Gain Bonds ₹50 Lakhs Cap & 6-Month Investment Window Sentinel
 * Reference: Section 54EC of Income Tax Act 1961, Finance Act 2018 (5-year lock-in & land/building scope).
 */

export interface Section54ecBondInput {
  longTermCapitalGainOnLandOrBuilding: number; // e.g. ₹80,00,000
  bondInvestmentAmount: number; // e.g. ₹50,00,000 (REC, PFC, NHAI, IRFC)
  priorBondInvestmentsInFyOrSubsequentFyForSameAsset: number;
  monthsElapsedSinceDateOfTransfer: number; // Must be <= 6 months
  isAssetLandOrBuilding: boolean; // Must be true under FA 2018 amendment
}

export interface Section54ecBondResult {
  isEligibleUnderSection54ec: boolean;
  statutoryMaxCapLimit: number; // ₹50,00,000
  effectiveBondInvestmentApproved: number;
  approvedSection54ecExemption: number;
  netTaxableLtcg: number;
  isWithinSixMonthWindow: boolean;
  bondLockinPeriodYears: number; // 5 years
  fixedCouponRatePercent: number; // 5.25% p.a.
  ineligibilityReason: string | null;
  complianceGuidance: string;
}

const SECTION_54EC_STATUTORY_CAP = 5000000; // ₹50,00,000
const SECTION_54EC_COUPON_RATE = 5.25; // 5.25% p.a. payable annually

export function calculateSection54ecBondRules(
  input: Section54ecBondInput
): Section54ecBondResult {
  const {
    longTermCapitalGainOnLandOrBuilding,
    bondInvestmentAmount,
    priorBondInvestmentsInFyOrSubsequentFyForSameAsset,
    monthsElapsedSinceDateOfTransfer,
    isAssetLandOrBuilding,
  } = input;

  if (!isAssetLandOrBuilding) {
    return {
      isEligibleUnderSection54ec: false,
      statutoryMaxCapLimit: SECTION_54EC_STATUTORY_CAP,
      effectiveBondInvestmentApproved: 0,
      approvedSection54ecExemption: 0,
      netTaxableLtcg: longTermCapitalGainOnLandOrBuilding,
      isWithinSixMonthWindow: monthsElapsedSinceDateOfTransfer <= 6,
      bondLockinPeriodYears: 5,
      fixedCouponRatePercent: SECTION_54EC_COUPON_RATE,
      ineligibilityReason:
        'Section 54EC applies exclusively to long-term capital gains arising from the transfer of land or building (or both).',
      complianceGuidance:
        'For gains on shares, gold, or other assets, claim Section 54F residential house exemption instead.',
    };
  }

  const isWithinWindow = monthsElapsedSinceDateOfTransfer <= 6;
  if (!isWithinWindow) {
    return {
      isEligibleUnderSection54ec: false,
      statutoryMaxCapLimit: SECTION_54EC_STATUTORY_CAP,
      effectiveBondInvestmentApproved: 0,
      approvedSection54ecExemption: 0,
      netTaxableLtcg: longTermCapitalGainOnLandOrBuilding,
      isWithinSixMonthWindow: false,
      bondLockinPeriodYears: 5,
      fixedCouponRatePercent: SECTION_54EC_COUPON_RATE,
      ineligibilityReason:
        'Statutory 6-month investment window expired. Section 54EC mandates investment within 6 months of transfer date.',
      complianceGuidance:
        'Investment must be completed within 180 days from the date of property deed registration.',
    };
  }

  // Under Section 54EC proviso, investment in bonds across the FY and subsequent FY for the same asset cannot exceed ₹50 Lakhs
  const remainingCap = Math.max(
    0,
    SECTION_54EC_STATUTORY_CAP - priorBondInvestmentsInFyOrSubsequentFyForSameAsset
  );
  const effectiveInvestment = Math.min(bondInvestmentAmount, remainingCap);
  const approvedExemption = Math.min(
    effectiveInvestment,
    longTermCapitalGainOnLandOrBuilding
  );
  const netTaxableLtcg = Math.max(
    0,
    longTermCapitalGainOnLandOrBuilding - approvedExemption
  );

  return {
    isEligibleUnderSection54ec: true,
    statutoryMaxCapLimit: SECTION_54EC_STATUTORY_CAP,
    effectiveBondInvestmentApproved: effectiveInvestment,
    approvedSection54ecExemption: approvedExemption,
    netTaxableLtcg,
    isWithinSixMonthWindow: true,
    bondLockinPeriodYears: 5,
    fixedCouponRatePercent: SECTION_54EC_COUPON_RATE,
    ineligibilityReason: null,
    complianceGuidance: `Section 54EC Approved: ₹${approvedExemption.toLocaleString()} capital gains exempted against ₹50 Lakhs statutory cap. Bonds (REC/PFC/NHAI/IRFC) locked for 5 years at ${SECTION_54EC_COUPON_RATE}% coupon. Net taxable LTCG: ₹${netTaxableLtcg.toLocaleString()}.`,
  };
}

