/**
 * Feature 237: Section 194M 5% TDS on Payment to Contractors & Professionals by Individuals/HUFs (₹50 Lakhs Annual Threshold)
 * Reference: Section 194M, Section 206AA of Income Tax Act 1961, Form 26QD.
 */

export interface Section194mInput {
  isPayerIndividualOrHufNotAudited: boolean; // Not liable to deduct under 194C/194H/194J
  isForPersonalPurposeOrNonAuditedBusiness: boolean; // e.g. wedding planner, home architect, interior decorator
  aggregatePaymentsToPayeeInFy: number; // Total payments to this contractor/professional in the FY
  currentPaymentAmount: number;
  payeeHasValidPan: boolean;
}

export interface Section194mResult {
  isTdsApplicable: boolean;
  statutoryThreshold: number; // ₹50 Lakhs
  excessAmountSubjectToTds: number;
  tdsRatePercent: number; // 5% standard, 20% without PAN
  tdsAmountWithheld: number;
  netPayoutToPayee: number;
  challanForm: "Form 26QD (PAN-based, No TAN Required)";
  complianceGuidance: string;
}

const SECTION_194M_THRESHOLD = 5000000; // ₹50 Lakhs

export function calculateSection194mPersonalPaymentTds(
  input: Section194mInput
): Section194mResult {
  const {
    isPayerIndividualOrHufNotAudited,
    isForPersonalPurposeOrNonAuditedBusiness,
    aggregatePaymentsToPayeeInFy,
    currentPaymentAmount,
    payeeHasValidPan,
  } = input;

  const isEligiblePayer =
    isPayerIndividualOrHufNotAudited && isForPersonalPurposeOrNonAuditedBusiness;

  if (!isEligiblePayer) {
    return {
      isTdsApplicable: false,
      statutoryThreshold: SECTION_194M_THRESHOLD,
      excessAmountSubjectToTds: 0,
      tdsRatePercent: 0,
      tdsAmountWithheld: 0,
      netPayoutToPayee: currentPaymentAmount,
      challanForm: "Form 26QD (PAN-based, No TAN Required)",
      complianceGuidance:
        "Ineligible for Section 194M: If payer is subject to tax audit for business/profession, standard Section 194C or Section 194J applies instead with mandatory TAN.",
    };
  }

  if (aggregatePaymentsToPayeeInFy <= SECTION_194M_THRESHOLD) {
    return {
      isTdsApplicable: false,
      statutoryThreshold: SECTION_194M_THRESHOLD,
      excessAmountSubjectToTds: 0,
      tdsRatePercent: 0,
      tdsAmountWithheld: 0,
      netPayoutToPayee: currentPaymentAmount,
      challanForm: "Form 26QD (PAN-based, No TAN Required)",
      complianceGuidance: `Aggregate payments to this payee in FY (₹${aggregatePaymentsToPayeeInFy.toLocaleString()}) are within ₹50 Lakhs statutory threshold. No Section 194M TDS applicable.`,
    };
  }

  // Calculate excess portion
  const priorPayments = aggregatePaymentsToPayeeInFy - currentPaymentAmount;
  let taxablePortion = 0;
  if (priorPayments >= SECTION_194M_THRESHOLD) {
    taxablePortion = currentPaymentAmount;
  } else {
    taxablePortion = aggregatePaymentsToPayeeInFy - SECTION_194M_THRESHOLD;
  }

  // Rate: 5% standard under Section 194M, 20% under Section 206AA without PAN
  const rate = payeeHasValidPan ? 5.0 : 20.0;
  const tdsAmount = Math.round((taxablePortion * rate) / 100);

  return {
    isTdsApplicable: true,
    statutoryThreshold: SECTION_194M_THRESHOLD,
    excessAmountSubjectToTds: taxablePortion,
    tdsRatePercent: rate,
    tdsAmountWithheld: tdsAmount,
    netPayoutToPayee: currentPaymentAmount - tdsAmount,
    challanForm: "Form 26QD (PAN-based, No TAN Required)",
    complianceGuidance: payeeHasValidPan
      ? `5% TDS (₹${tdsAmount.toLocaleString()}) deducted under Section 194M on payment exceeding ₹50L threshold (taxable base: ₹${taxablePortion.toLocaleString()}). Deposit via Form 26QD using PAN (no TAN required) within 30 days.`
      : `Penal 20% TDS (₹${tdsAmount.toLocaleString()}) withheld under Section 206AA due to missing payee PAN.`,
  };
}

