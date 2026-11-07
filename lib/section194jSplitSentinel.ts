/**
 * Feature 211: Section 194J(a) Technical Services 2% vs Section 194J(b) Professional 10% TDS Split Sentinel
 * Reference: Section 194J of Income Tax Act 1961 (amended by Finance Act 2020), CBDT Circulars.
 */

export type ServiceSubcategory194J =
  | "FEES_FOR_TECHNICAL_SERVICES_FTS" // 2%
  | "ROYALTY_CINEMATOGRAPHIC_FILMS" // 2%
  | "CALL_CENTER_OPERATOR" // 2%
  | "PROFESSIONAL_SERVICES_LEGAL_MEDICAL_CA_TECH_CONSULTANCY" // 10%
  | "DIRECTOR_REMUNERATION_SITTING_FEES" // 10% (NO ₹30k threshold!)
  | "NON_COMPETE_FEES"; // 10%

export interface Section194jSplitInput {
  serviceType: ServiceSubcategory194J;
  invoiceAmount: number;
  aggregatePaidInFyForCategory: number;
  hasValidPan: boolean;
}

export interface Section194jSplitResult {
  isTdsApplicable: boolean;
  statutoryThreshold: number; // ₹30,000 (except Director Fees which is ₹0)
  applicableTdsRate: number; // 2%, 10%, or 20% penal
  tdsDeductibleAmount: number;
  netPayableToServiceVendor: number;
  isDirectorFeeNoThresholdRuleApplied: boolean;
  complianceClassification: string;
}

const SECTION_194J_STANDARD_THRESHOLD = 30000; // ₹30,000 threshold

export function evaluateSection194jSplitTds(input: Section194jSplitInput): Section194jSplitResult {
  const { serviceType, invoiceAmount, aggregatePaidInFyForCategory, hasValidPan } = input;

  // Director Fees exception: Under Section 194J(1)(ba), TDS applies to director remuneration / sitting fees without ANY threshold (₹0 threshold)!
  const isDirector = serviceType === "DIRECTOR_REMUNERATION_SITTING_FEES";
  const statutoryThreshold = isDirector ? 0 : SECTION_194J_STANDARD_THRESHOLD;

  // Threshold check
  const isThresholdExceeded = aggregatePaidInFyForCategory > statutoryThreshold || isDirector;

  if (!isThresholdExceeded) {
    return {
      isTdsApplicable: false,
      statutoryThreshold,
      applicableTdsRate: 0,
      tdsDeductibleAmount: 0,
      netPayableToServiceVendor: invoiceAmount,
      isDirectorFeeNoThresholdRuleApplied: false,
      complianceClassification: `Total payments in FY (₹${aggregatePaidInFyForCategory.toLocaleString()}) are within ₹30,000 category threshold. No TDS required.`,
    };
  }

  // Determine standard rate:
  // 2% for FTS, royalty for cinematographic films, call center
  // 10% for professional services, director fees, non-compete fees
  let standardRate = 10;
  if (
    serviceType === "FEES_FOR_TECHNICAL_SERVICES_FTS" ||
    serviceType === "ROYALTY_CINEMATOGRAPHIC_FILMS" ||
    serviceType === "CALL_CENTER_OPERATOR"
  ) {
    standardRate = 2; // Reduced rate introduced by Finance Act 2020 to curb litigation
  }

  const effectiveRate = hasValidPan ? standardRate : 20; // Section 206AA penal rate
  const tdsAmount = Math.round((invoiceAmount * effectiveRate) / 100);

  return {
    isTdsApplicable: true,
    statutoryThreshold,
    applicableTdsRate: effectiveRate,
    tdsDeductibleAmount: tdsAmount,
    netPayableToServiceVendor: invoiceAmount - tdsAmount,
    isDirectorFeeNoThresholdRuleApplied: isDirector,
    complianceClassification: hasValidPan
      ? `${effectiveRate}% TDS deducted under Section 194J (${
          standardRate === 2 ? "2% Technical/FTS/Call Center" : "10% Professional/Director"
        }). Category threshold ₹${statutoryThreshold.toLocaleString()} exceeded.`
      : "Penal 20% TDS deducted under Section 206AA due to missing vendor PAN.",
  };
}

