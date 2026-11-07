/**
 * Feature 284: Section 194DA Life Insurance Policy Maturity 5% Net TDS Sentinel
 * Reference: Section 194DA, Section 10(10D) of Income Tax Act 1961, Finance Act 2019 & 2023 amendments.
 */

export interface LifeInsuranceMaturityInput {
  grossMaturityPayoutAmount: number; // e.g. ₹15,00,000
  totalPremiumsPaidOverTerm: number; // e.g. ₹9,00,000
  annualPremiumAmount: number; // e.g. ₹1,80,000
  minimumSumAssured: number; // e.g. ₹10,00,000 (18% of sum assured -> fails 10% rule)
  policyIssueDate: string; // YYYY-MM-DD
  isDeathClaim: boolean; // Death claims are always 100% tax-free under 10(10D) regardless of premium!
  isIssuedPostApril2023TraditionalWithPremiumAbove5L: boolean; // Budget 2023 cap
  hasValidPan: boolean;
}

export interface LifeInsuranceMaturityResult {
  isExemptUnderSection10_10D: boolean;
  exemptionFailureReason: string | null;
  taxableNetIncomeComponent: number; // Gross Payout - Total Premiums
  isTdsApplicableUnderSection194DA: boolean;
  statutoryTdsThreshold: number; // ₹1,00,000 gross payout
  tdsRatePercent: number; // 5% on net income (20% if no PAN)
  tdsAmountToDeduct: number;
  netPayoutToPolicyholder: number;
  complianceGuidance: string;
}

const SECTION_194DA_THRESHOLD = 100000; // ₹1,00,000

export function evaluateLifeInsuranceMaturityTds(
  input: LifeInsuranceMaturityInput
): LifeInsuranceMaturityResult {
  const {
    grossMaturityPayoutAmount,
    totalPremiumsPaidOverTerm,
    annualPremiumAmount,
    minimumSumAssured,
    policyIssueDate,
    isDeathClaim,
    isIssuedPostApril2023TraditionalWithPremiumAbove5L,
    hasValidPan,
  } = input;

  // Rule 1: Death claims are always 100% exempt under Section 10(10D)
  if (isDeathClaim) {
    return {
      isExemptUnderSection10_10D: true,
      exemptionFailureReason: null,
      taxableNetIncomeComponent: 0,
      isTdsApplicableUnderSection194DA: false,
      statutoryTdsThreshold: SECTION_194DA_THRESHOLD,
      tdsRatePercent: 0,
      tdsAmountToDeduct: 0,
      netPayoutToPolicyholder: grossMaturityPayoutAmount,
      complianceGuidance:
        'Death Claim Exemption: Sum received on the death of the insured is unconditionally EXEMPT under Section 10(10D). Zero TDS under Section 194DA.',
    };
  }

  // Rule 2: Budget 2023 ₹5 Lakhs annual premium cap on traditional policies
  if (isIssuedPostApril2023TraditionalWithPremiumAbove5L) {
    return calculateTaxableMaturity(
      'Budget 2023 Amendment: Annual premium exceeds ₹5,00,000 on non-ULIP policy issued on or after April 1, 2023.',
      grossMaturityPayoutAmount,
      totalPremiumsPaidOverTerm,
      hasValidPan
    );
  }

  // Rule 3: 10% premium to sum assured ratio (for policies issued on or after April 1, 2012)
  const issueTime = new Date(policyIssueDate).getTime();
  const april2012Time = new Date('2012-04-01').getTime();
  const maxAllowedPercentage = issueTime >= april2012Time ? 0.1 : 0.2; // 10% post 2012, 20% prior

  const maxAllowedAnnualPremium = minimumSumAssured * maxAllowedPercentage;
  const isPremiumRatioExceeded = annualPremiumAmount > maxAllowedAnnualPremium;

  if (isPremiumRatioExceeded) {
    const pctString = issueTime >= april2012Time ? '10%' : '20%';
    return calculateTaxableMaturity(
      `Section 10(10D) Ratio Breached: Annual premium (₹${annualPremiumAmount.toLocaleString()}) exceeds ${pctString} of the minimum sum assured (₹${maxAllowedAnnualPremium.toLocaleString()}).`,
      grossMaturityPayoutAmount,
      totalPremiumsPaidOverTerm,
      hasValidPan
    );
  }

  // Policy qualifies for 10(10D) exemption
  return {
    isExemptUnderSection10_10D: true,
    exemptionFailureReason: null,
    taxableNetIncomeComponent: 0,
    isTdsApplicableUnderSection194DA: false,
    statutoryTdsThreshold: SECTION_194DA_THRESHOLD,
    tdsRatePercent: 0,
    tdsAmountToDeduct: 0,
    netPayoutToPolicyholder: grossMaturityPayoutAmount,
    complianceGuidance:
      'Section 10(10D) Exemption Active: Premium is within 10% sum assured cap. Entire maturity proceeds are 100% tax-free. Zero TDS withheld by insurer.',
  };
}

function calculateTaxableMaturity(
  reason: string,
  grossPayout: number,
  totalPremiums: number,
  hasValidPan: boolean
): LifeInsuranceMaturityResult {
  const netIncome = Math.max(0, grossPayout - totalPremiums);
  const exceedsThreshold = grossPayout >= SECTION_194DA_THRESHOLD;

  let rate = 0;
  let tdsAmount = 0;

  if (exceedsThreshold && netIncome > 0) {
    rate = hasValidPan ? 5.0 : 20.0; // Section 194DA: 5% on net income
    tdsAmount = Math.round((netIncome * rate) / 100);
  }

  return {
    isExemptUnderSection10_10D: false,
    exemptionFailureReason: reason,
    taxableNetIncomeComponent: netIncome,
    isTdsApplicableUnderSection194DA: exceedsThreshold && netIncome > 0,
    statutoryTdsThreshold: SECTION_194DA_THRESHOLD,
    tdsRatePercent: rate,
    tdsAmountToDeduct: tdsAmount,
    netPayoutToPolicyholder: grossPayout - tdsAmount,
    complianceGuidance: `Section 194DA TDS Triggered: Policy fails 10(10D) (${reason}). 5% TDS (₹${tdsAmount.toLocaleString()}) deducted strictly on the net income component of ₹${netIncome.toLocaleString()} (Gross ₹${grossPayout.toLocaleString()} - Premiums ₹${totalPremiums.toLocaleString()}).`,
  };
}

