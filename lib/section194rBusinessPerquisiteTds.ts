/**
 * Feature 257: Section 194R 10% TDS on Business Perquisites & Benefits Exceeding ₹20,000
 * Reference: Section 194R of Income Tax Act 1961, CBDT Circular No. 12/2022 & 18/2022.
 */

export interface Section194rInput {
  fairMarketValueOfBenefitInKind: number; // e.g. ₹50,000 (iPhone, vacation package, car)
  monetaryCashBenefitProvided: number; // e.g. ₹10,000
  aggregateBenefitsProvidedInFySoFar: number; // Prior gifts/perquisites to same vendor/influencer
  isProviderIndividualOrHufNonAudit: boolean; // Exempt if turnover <= 1Cr (business) or 50L (profession)
  recipientProvidedPan: boolean;
  isBenefitInWhollyKindWithoutCashBuffer?: boolean;
}

export interface Section194rResult {
  isTdsApplicable: boolean;
  statutoryThreshold: number; // ₹20,000 in FY
  totalCumulativeBenefitValue: number;
  tdsRatePercent: number; // 10% with PAN, 20% under Section 206AA without PAN
  tdsAmountToDeduct: number;
  isProviderExemptUnderTurnoverProviso: boolean;
  releasePreconditionWarning: string | null;
  complianceGuidance: string;
}

const SECTION_194R_THRESHOLD = 20000; // ₹20,000 per FY

export function calculateSection194rBusinessPerquisiteTds(
  input: Section194rInput
): Section194rResult {
  const {
    fairMarketValueOfBenefitInKind,
    monetaryCashBenefitProvided,
    aggregateBenefitsProvidedInFySoFar,
    isProviderIndividualOrHufNonAudit,
    recipientProvidedPan,
    isBenefitInWhollyKindWithoutCashBuffer = false,
  } = input;

  const currentTransactionValue = fairMarketValueOfBenefitInKind + monetaryCashBenefitProvided;
  const totalCumulativeBenefitValue = aggregateBenefitsProvidedInFySoFar + currentTransactionValue;

  if (isProviderIndividualOrHufNonAudit) {
    return {
      isTdsApplicable: false,
      statutoryThreshold: SECTION_194R_THRESHOLD,
      totalCumulativeBenefitValue,
      tdsRatePercent: 0,
      tdsAmountToDeduct: 0,
      isProviderExemptUnderTurnoverProviso: true,
      releasePreconditionWarning: null,
      complianceGuidance:
        'Provider is an Individual/HUF whose business turnover was <= ₹1 Crore (or profession receipts <= ₹50 Lakhs) in preceding FY. Exempt from Section 194R deduction.',
    };
  }

  const exceedsThreshold = totalCumulativeBenefitValue > SECTION_194R_THRESHOLD;
  const rate = recipientProvidedPan ? 10.0 : 20.0;
  const tdsAmount = exceedsThreshold ? Math.round((currentTransactionValue * rate) / 100) : 0;

  let releaseWarning: string | null = null;
  if (exceedsThreshold && isBenefitInWhollyKindWithoutCashBuffer && monetaryCashBenefitProvided < tdsAmount) {
    releaseWarning = `Benefit is in kind (₹${fairMarketValueOfBenefitInKind.toLocaleString()}) with insufficient cash. Under Section 194R(1) Proviso, the benefit CANNOT be handed over until the recipient furnishes advance tax challan BSR code or provider deposits TDS directly.`;
  }

  return {
    isTdsApplicable: exceedsThreshold,
    statutoryThreshold: SECTION_194R_THRESHOLD,
    totalCumulativeBenefitValue,
    tdsRatePercent: exceedsThreshold ? rate : 0,
    tdsAmountToDeduct: tdsAmount,
    isProviderExemptUnderTurnoverProviso: false,
    releasePreconditionWarning: releaseWarning,
    complianceGuidance: exceedsThreshold
      ? `Section 194R applies: Cumulative business perquisites of ₹${totalCumulativeBenefitValue.toLocaleString()} exceed statutory ₹20,000 threshold. Deduct/deposit ₹${tdsAmount.toLocaleString()} (${rate}%) before releasing benefit.`
      : `Section 194R safe harbor: Cumulative benefit value of ₹${totalCumulativeBenefitValue.toLocaleString()} is within the ₹20,000 statutory exemption threshold.`,
  };
}

