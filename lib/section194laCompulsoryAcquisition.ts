/**
 * Feature 265: Section 194LA vs Section 194-IA Land Acquisition TDS Sentinel
 * Reference: Section 194LA, Section 194-IA of Income Tax Act 1961, Section 96 of RFCTLARR Act 2013, CBDT Circular No. 36/2016.
 */

export interface LandAcquisitionInput {
  compensationOrConsiderationAmount: number; // e.g. ₹85,00,000
  acquisitionType: 'COMPULSORY_GOVT_ACQUISITION_RFCTLARR' | 'COMPULSORY_ACQUISITION_OTHER_ACT' | 'VOLUNTARY_SALE_TRANSFER';
  isAgriculturalLand: boolean; // Rural or urban agricultural
  recipientHasValidPan: boolean;
}

export interface LandAcquisitionResult {
  applicableSection: 'SECTION_194LA' | 'SECTION_194_IA' | 'RFCTLARR_SECTION_96_EXEMPT';
  isTdsApplicable: boolean;
  statutoryThreshold: number; // ₹2.5 Lakhs for 194LA; ₹50 Lakhs for 194-IA; N/A for RFCTLARR
  tdsRatePercent: number; // 0% if RFCTLARR exempt, 10% for 194LA, 1% for 194-IA, 20% without PAN
  tdsAmountToDeduct: number;
  netCompensationPayable: number;
  isCapitalGainTaxExempt: boolean;
  complianceGuidance: string;
}

const SECTION_194LA_THRESHOLD = 250000; // ₹2.5 Lakhs
const SECTION_194IA_THRESHOLD = 5000000; // ₹50 Lakhs

export function evaluateLandAcquisitionTds(input: LandAcquisitionInput): LandAcquisitionResult {
  const {
    compensationOrConsiderationAmount,
    acquisitionType,
    isAgriculturalLand,
    recipientHasValidPan,
  } = input;

  // RFCTLARR Act 2013 Section 96 Exemption:
  // CBDT Circular 36/2016: Compensation received under RFCTLARR Act 2013 is exempt from tax and TDS
  if (acquisitionType === 'COMPULSORY_GOVT_ACQUISITION_RFCTLARR') {
    return {
      applicableSection: 'RFCTLARR_SECTION_96_EXEMPT',
      isTdsApplicable: false,
      statutoryThreshold: 0,
      tdsRatePercent: 0,
      tdsAmountToDeduct: 0,
      netCompensationPayable: compensationOrConsiderationAmount,
      isCapitalGainTaxExempt: true,
      complianceGuidance:
        'RFCTLARR Act Section 96 & CBDT Circular 36/2016: Compensation and enhanced awards are totally EXEMPT from Income Tax. Zero TDS deductible under Section 194LA or Section 194-IA.',
    };
  }

  // Voluntary Sale / Transfer -> Section 194-IA
  if (acquisitionType === 'VOLUNTARY_SALE_TRANSFER') {
    if (isAgriculturalLand) {
      return {
        applicableSection: 'SECTION_194_IA',
        isTdsApplicable: false,
        statutoryThreshold: SECTION_194IA_THRESHOLD,
        tdsRatePercent: 0,
        tdsAmountToDeduct: 0,
        netCompensationPayable: compensationOrConsiderationAmount,
        isCapitalGainTaxExempt: false,
        complianceGuidance:
          'Agricultural land transfer is excluded from Section 194-IA under Explanation (a) to Section 194-IA.',
      };
    }

    const exceeds = compensationOrConsiderationAmount >= SECTION_194IA_THRESHOLD;
    const rate = recipientHasValidPan ? 1.0 : 20.0;
    const tds = exceeds ? Math.round((compensationOrConsiderationAmount * rate) / 100) : 0;
    return {
      applicableSection: 'SECTION_194_IA',
      isTdsApplicable: exceeds,
      statutoryThreshold: SECTION_194IA_THRESHOLD,
      tdsRatePercent: exceeds ? rate : 0,
      tdsAmountToDeduct: tds,
      netCompensationPayable: compensationOrConsiderationAmount - tds,
      isCapitalGainTaxExempt: false,
      complianceGuidance: exceeds
        ? `Section 194-IA applies to voluntary transfer: 1% TDS (₹${tds.toLocaleString()}) must be deducted by buyer via Form 26QB.`
        : `Consideration below ₹50 Lakhs threshold. Zero TDS under Section 194-IA.`,
    };
  }

  // Compulsory Acquisition under other acts (e.g. state legacy acts without RFCTLARR) -> Section 194LA
  if (isAgriculturalLand) {
    return {
      applicableSection: 'SECTION_194LA',
      isTdsApplicable: false,
      statutoryThreshold: SECTION_194LA_THRESHOLD,
      tdsRatePercent: 0,
      tdsAmountToDeduct: 0,
      netCompensationPayable: compensationOrConsiderationAmount,
      isCapitalGainTaxExempt: false,
      complianceGuidance:
        'Section 194LA proviso explicitly excludes agricultural land from TDS.',
    };
  }

  const exceeds194la = compensationOrConsiderationAmount > SECTION_194LA_THRESHOLD;
  const rate194la = recipientHasValidPan ? 10.0 : 20.0;
  const tds194la = exceeds194la ? Math.round((compensationOrConsiderationAmount * rate194la) / 100) : 0;

  return {
    applicableSection: 'SECTION_194LA',
    isTdsApplicable: exceeds194la,
    statutoryThreshold: SECTION_194LA_THRESHOLD,
    tdsRatePercent: exceeds194la ? rate194la : 0,
    tdsAmountToDeduct: tds194la,
    netCompensationPayable: compensationOrConsiderationAmount - tds194la,
    isCapitalGainTaxExempt: false,
    complianceGuidance: exceeds194la
      ? `Section 194LA applies: 10% TDS (₹${tds194la.toLocaleString()}) deducted by acquiring authority on non-agricultural compulsory acquisition exceeding ₹2.5 Lakhs.`
      : `Compensation is within ₹2.5 Lakhs safe harbor under Section 194LA.`,
  };
}

