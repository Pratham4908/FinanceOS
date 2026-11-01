/**
 * Feature 205: Section 206AB / 206CCA Higher TDS/TCS Rates for Non-Filers of ITR
 * Reference: Section 206AB & Section 206CCA of Income Tax Act 1961, CBDT Circular No. 11/2021.
 */

export interface Section206abInput {
  hasFiledItrForPrecedingYear: boolean;
  aggregateTdsTcsPrecedingYear: number; // Must be >= ₹50,000 to trigger specified person non-filer status
  normalTdsOrTcsRate: number; // e.g. 10% under 194J or 1% under 194C
  paymentAmount: number;
  sectionCode: string; // e.g. "194C", "194J", "194I", "206C"
  isSalaryOrProvidentFundOrLottery: boolean; // Excluded sections: 192 (salary), 192A (EPF), 194B/194BB (lottery), 194IA/IB/M/S
}

export interface Section206abResult {
  isSpecifiedPersonNonFiler: boolean;
  isSectionExcludedFrom206AB: boolean;
  standardTdsRate: number;
  punitiveTdsRate: number; // Higher of: 2x normal rate or 5%
  finalEffectiveRate: number;
  standardTdsAmount: number;
  punitiveTdsAmount: number;
  incrementalTaxPenalty: number;
  complianceVerdict: string;
}

const SECTION_206AB_TDS_THRESHOLD = 50000; // ₹50,000 aggregate TDS/TCS in preceding FY

export function evaluateSection206abNonFilerTds(input: Section206abInput): Section206abResult {
  const {
    hasFiledItrForPrecedingYear,
    aggregateTdsTcsPrecedingYear,
    normalTdsOrTcsRate,
    paymentAmount,
    sectionCode,
    isSalaryOrProvidentFundOrLottery,
  } = input;

  const standardTdsAmount = Math.round((paymentAmount * normalTdsOrTcsRate) / 100);

  // Excluded sections check: Sections 192, 192A, 194B, 194BB, 194-IA, 194-IB, 194M, 194S are exempt from 206AB
  if (isSalaryOrProvidentFundOrLottery) {
    return {
      isSpecifiedPersonNonFiler: false,
      isSectionExcludedFrom206AB: true,
      standardTdsRate: normalTdsOrTcsRate,
      punitiveTdsRate: normalTdsOrTcsRate,
      finalEffectiveRate: normalTdsOrTcsRate,
      standardTdsAmount,
      punitiveTdsAmount: standardTdsAmount,
      incrementalTaxPenalty: 0,
      complianceVerdict: `Section ${sectionCode} is statutorily exempted from Section 206AB punitive TDS. Standard rate of ${normalTdsOrTcsRate}% applies.`,
    };
  }

  // Specified Person Definition:
  // 1. Has NOT filed return of income for the assessment year relevant to previous year for which time limit under 139(1) has expired.
  // 2. Aggregate of TDS and TCS in the previous year was ₹50,000 or more.
  const isSpecifiedPerson = !hasFiledItrForPrecedingYear && aggregateTdsTcsPrecedingYear >= SECTION_206AB_TDS_THRESHOLD;

  if (!isSpecifiedPerson) {
    return {
      isSpecifiedPersonNonFiler: false,
      isSectionExcludedFrom206AB: false,
      standardTdsRate: normalTdsOrTcsRate,
      punitiveTdsRate: normalTdsOrTcsRate,
      finalEffectiveRate: normalTdsOrTcsRate,
      standardTdsAmount,
      punitiveTdsAmount: standardTdsAmount,
      incrementalTaxPenalty: 0,
      complianceVerdict:
        "Compliant payee / TDS below ₹50,000. Standard TDS rate applies under Income Tax Act.",
    };
  }

  // Punitive Rate under Section 206AB: HIGHER of:
  // (i) Twice the rate specified in relevant provision (2 * normal rate)
  // (ii) Twice the rate or rates in force
  // (iii) 5%
  const twiceRate = normalTdsOrTcsRate * 2;
  const punitiveRate = Math.max(twiceRate, 5);
  const punitiveAmount = Math.round((paymentAmount * punitiveRate) / 100);
  const incrementalPenalty = punitiveAmount - standardTdsAmount;

  return {
    isSpecifiedPersonNonFiler: true,
    isSectionExcludedFrom206AB: false,
    standardTdsRate: normalTdsOrTcsRate,
    punitiveTdsRate: punitiveRate,
    finalEffectiveRate: punitiveRate,
    standardTdsAmount,
    punitiveTdsAmount: punitiveAmount,
    incrementalTaxPenalty: incrementalPenalty,
    complianceVerdict: `WARNING: Specified non-filer detected under Section 206AB! Punitive rate applied: ${punitiveRate}% (Higher of 2x normal rate or 5%). Incremental penalty: +₹${incrementalPenalty.toLocaleString()}.`,
  };
}
