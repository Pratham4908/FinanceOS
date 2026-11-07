/**
 * Feature 254: Section 194-O E-Commerce Marketplace Participant TDS Sentinel (Budget 2024 Slashed 0.1% Rate)
 * Reference: Section 194-O, Finance (No. 2) Act 2024 (0.1% rate w.e.f. Oct 1, 2024), Section 206AA.
 */

export interface Section194oInput {
  grossGrossSalesAmountFacilitated: number; // e.g. ₹8,00,000
  isParticipantIndividualOrHuf: boolean;
  participantHasValidPanOrAadhaar: boolean;
  isTransactionPostOctober2024?: boolean; // Rate slash trigger
}

export interface Section194oResult {
  isTdsApplicable: boolean;
  isSmallIndividualSellerExempt: boolean; // Individual <= ₹5 Lakhs with PAN
  statutoryThreshold: number; // ₹5,00,000 for individual/HUF; ₹0 for companies/LLPs
  tdsRatePercent: number; // 0.1% post Oct 1, 2024 (was 1% prior), 5% without PAN
  tdsAmountWithheldByPlatform: number;
  netPayoutToSeller: number;
  complianceGuidance: string;
}

const INDIVIDUAL_HUF_EXEMPTION_THRESHOLD = 500000; // ₹5 Lakhs

export function calculateSection194oEcommerceTds(input: Section194oInput): Section194oResult {
  const {
    grossGrossSalesAmountFacilitated,
    isParticipantIndividualOrHuf,
    participantHasValidPanOrAadhaar,
    isTransactionPostOctober2024 = true,
  } = input;

  // Small Individual/HUF seller exemption under Section 194-O(2):
  // Gross sales <= ₹5 Lakhs AND PAN/Aadhaar furnished
  const isSmallSeller =
    isParticipantIndividualOrHuf &&
    participantHasValidPanOrAadhaar &&
    grossGrossSalesAmountFacilitated <= INDIVIDUAL_HUF_EXEMPTION_THRESHOLD;

  if (isSmallSeller) {
    return {
      isTdsApplicable: false,
      isSmallIndividualSellerExempt: true,
      statutoryThreshold: INDIVIDUAL_HUF_EXEMPTION_THRESHOLD,
      tdsRatePercent: 0,
      tdsAmountWithheldByPlatform: 0,
      netPayoutToSeller: grossGrossSalesAmountFacilitated,
      complianceGuidance: `Small Individual/HUF Seller Exemption: Gross annual e-commerce sales of ₹${grossGrossSalesAmountFacilitated.toLocaleString()} are within the statutory ₹5 Lakhs threshold under Section 194-O(2). Zero TDS withheld by marketplace platform.`,
    };
  }

  // Rate determination:
  // Post Budget 2024 (w.e.f. 1-Oct-2024): 0.1% (reduced from 1.0%)
  // If PAN/Aadhaar not furnished: 5.0% under Section 206AA
  let rate = 0.1;
  if (!participantHasValidPanOrAadhaar) {
    rate = 5.0;
  } else if (!isTransactionPostOctober2024) {
    rate = 1.0;
  } else {
    rate = 0.1; // Budget 2024 relief!
  }

  const tdsAmount = Math.round((grossGrossSalesAmountFacilitated * rate) / 100);

  return {
    isTdsApplicable: true,
    isSmallIndividualSellerExempt: false,
    statutoryThreshold: isParticipantIndividualOrHuf ? INDIVIDUAL_HUF_EXEMPTION_THRESHOLD : 0,
    tdsRatePercent: rate,
    tdsAmountWithheldByPlatform: tdsAmount,
    netPayoutToSeller: grossGrossSalesAmountFacilitated - tdsAmount,
    complianceGuidance: participantHasValidPanOrAadhaar
      ? `Budget 2024 Slashed Rate Active: E-commerce operator deducted 0.1% TDS (₹${tdsAmount.toLocaleString()}) on gross sales of ₹${grossGrossSalesAmountFacilitated.toLocaleString()} under Section 194-O. Credit available in Form 26AS/AIS.`
      : `Penal 5.0% TDS (₹${tdsAmount.toLocaleString()}) withheld under Section 206AA due to missing seller PAN/Aadhaar.`,
  };
}

