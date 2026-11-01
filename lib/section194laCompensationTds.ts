/**
 * Feature 187: Section 194LA Land Acquisition Compensation 10% TDS & RFCTLARR Exemption Shield
 * Reference: Section 194LA, Section 96 of RFCTLARR Act 2013, CBDT Circular No. 36/2016.
 */

export interface LandAcquisitionCompensationInput {
  compensationAmount: number;
  isRfctlarrAct: boolean; // Right to Fair Compensation and Transparency in Land Acquisition Act
  isAgriculturalLand: boolean; // Section 194LA excludes agricultural land
  hasValidPan: boolean;
}

export interface LandAcquisitionCompensationResult {
  tdsApplicable: boolean;
  tdsRate: number; // 0%, 10%, or 20% (if no PAN)
  tdsAmount: number;
  netDisbursement: number;
  isTaxExempt: boolean;
  exemptionSection: string;
  panPenaltyRate: number;
  guidanceNote: string;
}

const SECTION_194LA_THRESHOLD = 250000; // ₹2.5 Lakhs

export function calculateSection194laTds(
  input: LandAcquisitionCompensationInput
): LandAcquisitionCompensationResult {
  const { compensationAmount, isRfctlarrAct, isAgriculturalLand, hasValidPan } = input;

  // Case 1: Compulsory acquisition under RFCTLARR Act 2013
  // Under Section 96 of RFCTLARR Act and CBDT Circular 36/2016, compensation is 100% tax exempt
  if (isRfctlarrAct) {
    return {
      tdsApplicable: false,
      tdsRate: 0,
      tdsAmount: 0,
      netDisbursement: compensationAmount,
      isTaxExempt: true,
      exemptionSection: "Section 96 RFCTLARR Act 2013 / Circular 36/2016",
      panPenaltyRate: 0,
      guidanceNote:
        "Compulsory acquisition under RFCTLARR Act is completely exempt from income tax and TDS under CBDT Circular 36/2016.",
    };
  }

  // Case 2: Agricultural land is explicitly excluded from Section 194LA
  if (isAgriculturalLand) {
    return {
      tdsApplicable: false,
      tdsRate: 0,
      tdsAmount: 0,
      netDisbursement: compensationAmount,
      isTaxExempt: true,
      exemptionSection: "Section 194LA Agricultural Land Exclusion / Section 10(37)",
      panPenaltyRate: 0,
      guidanceNote:
        "Compensation for compulsory acquisition of agricultural land is excluded from Section 194LA TDS.",
    };
  }

  // Case 3: Commercial / Non-agricultural land under threshold (<= ₹2,50,000)
  if (compensationAmount <= SECTION_194LA_THRESHOLD) {
    return {
      tdsApplicable: false,
      tdsRate: 0,
      tdsAmount: 0,
      netDisbursement: compensationAmount,
      isTaxExempt: false,
      exemptionSection: "Below ₹2.5 Lakh Section 194LA Threshold",
      panPenaltyRate: 0,
      guidanceNote:
        "Aggregate compensation in FY is within the ₹2,50,000 threshold. Zero TDS withheld, but taxable under Capital Gains.",
    };
  }

  // Case 4: Exceeds threshold -> TDS applies
  const effectiveRate = hasValidPan ? 10 : 20; // Section 206AA penal rate if no PAN
  const tdsAmount = Math.round((compensationAmount * effectiveRate) / 100);

  return {
    tdsApplicable: true,
    tdsRate: effectiveRate,
    tdsAmount,
    netDisbursement: compensationAmount - tdsAmount,
    isTaxExempt: false,
    exemptionSection: "None (Taxable Capital Asset)",
    panPenaltyRate: hasValidPan ? 0 : 20,
    guidanceNote: hasValidPan
      ? "Standard 10% TDS deducted under Section 194LA on compensation exceeding ₹2.5L."
      : "Penal 20% TDS deducted under Section 206AA due to missing/invalid PAN.",
  };
}
