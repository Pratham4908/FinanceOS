/**
 * Feature 263: Section 206AB / Section 206CCA Higher TDS/TCS Rates for Non-Filers of ITR Sentinel
 * Reference: Section 206AB, Section 206CCA of Income Tax Act 1961, CBDT Circular No. 11/2021.
 */

export interface NonFilerSentinelInput {
  sectionCode: string; // e.g. "194C", "194J", "194Q", "194-IA", "206C(1H)"
  standardTdsTcsRatePercent: number; // e.g. 1.0%, 10.0%, 0.1%
  transactionAmount: number; // e.g. ₹5,00,000
  hasFiledItrForPrecedingFy: boolean;
  precedingFyAggregateTdsTcsCredited: number; // e.g. ₹65,000 (threshold ₹50,000)
  isNonResidentWithoutPermanentEstablishment: boolean;
}

export interface NonFilerSentinelResult {
  isSectionExcludedFromHigherRate: boolean;
  isPayeeSpecifiedNonFiler: boolean;
  effectiveTdsTcsRatePercent: number;
  statutoryCalculationBasis: string;
  taxWithheldOrCollectedAmount: number;
  excessTaxDueToNonCompliance: number;
  complianceGuidance: string;
}

// Statutory exclusions under Section 206AB(3)
const EXCLUDED_SECTIONS = [
  '192',
  '192A',
  '194B',
  '194BB',
  '194BA',
  '194-IA',
  '194-IB',
  '194M',
  '194N',
];

const NON_FILER_TDS_THRESHOLD = 50000; // ₹50,000 TDS/TCS in preceding year
const MINIMUM_FLOOR_RATE_PERCENT = 5.0; // 5% statutory floor

export function evaluateNonFilerTdsTcs(input: NonFilerSentinelInput): NonFilerSentinelResult {
  const {
    sectionCode,
    standardTdsTcsRatePercent,
    transactionAmount,
    hasFiledItrForPrecedingFy,
    precedingFyAggregateTdsTcsCredited,
    isNonResidentWithoutPermanentEstablishment,
  } = input;

  const normalizedSection = sectionCode.toUpperCase().replace(/\s+/g, '');
  const isExcluded = EXCLUDED_SECTIONS.some((sec) => normalizedSection.includes(sec));

  // Non-resident without PE is exempt under Section 206AB(3) proviso
  if (isNonResidentWithoutPermanentEstablishment) {
    const normalTax = Math.round((transactionAmount * standardTdsTcsRatePercent) / 100);
    return {
      isSectionExcludedFromHigherRate: false,
      isPayeeSpecifiedNonFiler: false,
      effectiveTdsTcsRatePercent: standardTdsTcsRatePercent,
      statutoryCalculationBasis: 'Standard statutory rate (Non-resident PE exemption)',
      taxWithheldOrCollectedAmount: normalTax,
      excessTaxDueToNonCompliance: 0,
      complianceGuidance:
        'Payee is a Non-Resident without Permanent Establishment in India. Exempt from Section 206AB / 206CCA penal rates.',
    };
  }

  if (isExcluded) {
    const normalTax = Math.round((transactionAmount * standardTdsTcsRatePercent) / 100);
    return {
      isSectionExcludedFromHigherRate: true,
      isPayeeSpecifiedNonFiler: false,
      effectiveTdsTcsRatePercent: standardTdsTcsRatePercent,
      statutoryCalculationBasis: 'Standard rate (Carve-out under Sec 206AB(3))',
      taxWithheldOrCollectedAmount: normalTax,
      excessTaxDueToNonCompliance: 0,
      complianceGuidance: `Section ${sectionCode} is explicitly carved out from Section 206AB/206CCA under subsection (3). Standard rate applies.`,
    };
  }

  // Check if payee is a specified person
  const isSpecifiedPerson =
    !hasFiledItrForPrecedingFy && precedingFyAggregateTdsTcsCredited >= NON_FILER_TDS_THRESHOLD;

  if (!isSpecifiedPerson) {
    const normalTax = Math.round((transactionAmount * standardTdsTcsRatePercent) / 100);
    return {
      isSectionExcludedFromHigherRate: false,
      isPayeeSpecifiedNonFiler: false,
      effectiveTdsTcsRatePercent: standardTdsTcsRatePercent,
      statutoryCalculationBasis: 'Standard rate (Payee filed ITR or TDS < ₹50k)',
      taxWithheldOrCollectedAmount: normalTax,
      excessTaxDueToNonCompliance: 0,
      complianceGuidance:
        'Payee is compliant (ITR filed or aggregate preceding TDS/TCS < ₹50,000). Standard rate applies.',
    };
  }

  // Higher rate calculation: Higher of twice standard rate (2x) or 5%
  const twiceRate = standardTdsTcsRatePercent * 2;
  const penalRate = Math.max(twiceRate, MINIMUM_FLOOR_RATE_PERCENT);
  const penalTax = Math.round((transactionAmount * penalRate) / 100);
  const normalTax = Math.round((transactionAmount * standardTdsTcsRatePercent) / 100);
  const excessTax = penalTax - normalTax;

  return {
    isSectionExcludedFromHigherRate: false,
    isPayeeSpecifiedNonFiler: true,
    effectiveTdsTcsRatePercent: penalRate,
    statutoryCalculationBasis: `Higher of 2x (${twiceRate}%) or 5% floor`,
    taxWithheldOrCollectedAmount: penalTax,
    excessTaxDueToNonCompliance: excessTax,
    complianceGuidance: `PENAL TDS WARNING (Section 206AB/CCA): Payee failed to file ITR and had ₹${precedingFyAggregateTdsTcsCredited.toLocaleString()} TDS/TCS. Rate jumped from ${standardTdsTcsRatePercent}% to ${penalRate}%. Extra deduction: ₹${excessTax.toLocaleString()}. Check CBDT Compliance Portal before processing.`,
  };
}

