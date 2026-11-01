/**
 * Feature 191: Section 194EE National Savings Scheme (NSS-87) Withdrawal TDS
 * Reference: Section 194EE of the Income Tax Act 1961.
 */

export interface Section194eeNssInput {
  withdrawalAmount: number;
  isPaidToLegalHeirOnDeath: boolean;
  hasValidPan: boolean;
  hasSubmitted15G15H: boolean;
}

export interface Section194eeNssResult {
  isTdsApplicable: boolean;
  statutoryThreshold: number; // ₹2,500
  tdsRate: number; // 20% standard, 20% penal if no PAN
  tdsAmount: number;
  netDisbursement: number;
  taxableStatus: string;
  reason: string;
}

const SECTION_194EE_THRESHOLD = 2500;

export function calculateSection194eeNssTds(input: Section194eeNssInput): Section194eeNssResult {
  const { withdrawalAmount, isPaidToLegalHeirOnDeath, hasValidPan, hasSubmitted15G15H } = input;

  // Case 1: Payment to legal heir upon death of the depositor is completely exempt from 194EE TDS
  if (isPaidToLegalHeirOnDeath) {
    return {
      isTdsApplicable: false,
      statutoryThreshold: SECTION_194EE_THRESHOLD,
      tdsRate: 0,
      tdsAmount: 0,
      netDisbursement: withdrawalAmount,
      taxableStatus: "EXEMPT_LEGAL_HEIR",
      reason: "Payments made to legal heirs on the death of the NSS depositor are exempt from TDS under proviso to Section 194EE.",
    };
  }

  // Case 2: Aggregate payment under ₹2,500 in the financial year
  if (withdrawalAmount < SECTION_194EE_THRESHOLD) {
    return {
      isTdsApplicable: false,
      statutoryThreshold: SECTION_194EE_THRESHOLD,
      tdsRate: 0,
      tdsAmount: 0,
      netDisbursement: withdrawalAmount,
      taxableStatus: "BELOW_STATUTORY_THRESHOLD",
      reason: `NSS withdrawal amount is less than ₹${SECTION_194EE_THRESHOLD} statutory threshold. No TDS deductible.`,
    };
  }

  // Case 3: Form 15G / 15H submitted
  if (hasSubmitted15G15H && hasValidPan) {
    return {
      isTdsApplicable: false,
      statutoryThreshold: SECTION_194EE_THRESHOLD,
      tdsRate: 0,
      tdsAmount: 0,
      netDisbursement: withdrawalAmount,
      taxableStatus: "ZERO_TDS_DECLARATION",
      reason: "Zero TDS applied based on valid Form 15G/15H self-declaration with valid PAN.",
    };
  }

  // Case 4: Standard TDS @ 20%
  const effectiveRate = 20; // 20% under 194EE (and 20% under 206AA if no PAN)
  const tdsAmount = Math.round((withdrawalAmount * effectiveRate) / 100);

  return {
    isTdsApplicable: true,
    statutoryThreshold: SECTION_194EE_THRESHOLD,
    tdsRate: effectiveRate,
    tdsAmount,
    netDisbursement: withdrawalAmount - tdsAmount,
    taxableStatus: "TDS_DEDUCTED",
    reason: hasValidPan
      ? "20% TDS deducted at source under Section 194EE on NSS-87 withdrawal >= ₹2,500."
      : "20% TDS deducted under Section 194EE / Section 206AA (missing PAN).",
  };
}
