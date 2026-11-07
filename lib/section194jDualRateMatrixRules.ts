/**
 * Feature 290: Section 194J Professional & Technical Services Dual TDS Rates (2% vs 10%) & Call Centre Matrix
 * 
 * Statutory Income Tax Act Provisions:
 * - Section 194J governs fees for professional or technical services.
 * - Categorization & TDS Rates (amended post Finance Act 2020):
 *   1) Fees for Technical Services (FTS) (other than professional services): 2%
 *   2) Call Centre operations: 2%
 *   3) Royalty in nature of consideration for sale, distribution or exhibition of cinematographic films: 2%
 *   4) Fees for Professional Services (Legal, Medical, Engineering, Architectural, CA, CS, Actuary, Interior decoration, Advertising, Authorized representatives): 10%
 *   5) Royalty (other than cinematographic films): 10%
 *   6) Non-compete fees under Section 28(va): 10%
 *   7) Director Remuneration / Sitting Fees (other than salaries covered under Section 192): 10% on entire amount without ₹30,000 threshold exemption.
 * - Thresholds under Section 194J(1) Proviso:
 *   - ₹30,000 per financial year applied separately for each of the 4 streams:
 *     (a) Professional fees, (b) Technical fees, (c) Royalty, (d) Non-compete fees.
 *   - Exception: For Director Remuneration, threshold is ₹0 (TDS applies on first rupee).
 * - Section 206AA:
 *   - Penal rate of 20% applies if valid PAN is not provided.
 */

export type Section194jCategory =
  | "PROFESSIONAL_SERVICES"
  | "TECHNICAL_SERVICES_FTS"
  | "CALL_CENTRE_OPERATIONS"
  | "CINEMATOGRAPHIC_FILM_ROYALTY"
  | "OTHER_ROYALTY"
  | "NON_COMPETE_FEE"
  | "DIRECTOR_REMUNERATION";

export interface Section194jInput {
  category: Section194jCategory;
  paymentAmount: number;
  priorPaymentsInFyForSameCategory: number;
  hasValidPan: boolean;
}

export interface Section194jResult {
  category: Section194jCategory;
  isTdsApplicable: boolean;
  tdsRatePercent: number;
  tdsAmount: number;
  netPayableToPayee: number;
  statutoryThreshold: number;
  cumulativeFyAmount: number;
  isPenalRateUnder206AA: boolean;
  legalProvisionSummary: string;
}

export const SEC_194J_STANDARD_THRESHOLD = 30000;

export function evaluateSection194jTds(input: Section194jInput): Section194jResult {
  const { category, paymentAmount, priorPaymentsInFyForSameCategory, hasValidPan } = input;

  const cumulativeFyAmount = priorPaymentsInFyForSameCategory + paymentAmount;
  const statutoryThreshold = category === "DIRECTOR_REMUNERATION" ? 0 : SEC_194J_STANDARD_THRESHOLD;

  // Check PAN (Section 206AA)
  if (!hasValidPan) {
    const tdsRate = 20;
    const tdsAmount = Math.round((paymentAmount * tdsRate) / 100);
    return {
      category,
      isTdsApplicable: true,
      tdsRatePercent: tdsRate,
      tdsAmount,
      netPayableToPayee: paymentAmount - tdsAmount,
      statutoryThreshold,
      cumulativeFyAmount,
      isPenalRateUnder206AA: true,
      legalProvisionSummary:
        "Section 206AA penal rate of 20% triggered due to absent or invalid PAN.",
    };
  }

  // Threshold check
  const thresholdExceeded = cumulativeFyAmount > statutoryThreshold;
  if (!thresholdExceeded) {
    return {
      category,
      isTdsApplicable: false,
      tdsRatePercent: 0,
      tdsAmount: 0,
      netPayableToPayee: paymentAmount,
      statutoryThreshold,
      cumulativeFyAmount,
      isPenalRateUnder206AA: false,
      legalProvisionSummary: `Cumulative payments (₹${cumulativeFyAmount.toLocaleString("en-IN")}) <= ₹${statutoryThreshold.toLocaleString("en-IN")}. No TDS required.`,
    };
  }

  // Dual Rate Matrix
  let standardRate = 10;
  let summary = "";

  switch (category) {
    case "TECHNICAL_SERVICES_FTS":
      standardRate = 2; // Finance Act 2020 reduced rate to ease litigation with 194C
      summary = "Section 194J(1)(II): Technical Services (FTS) attracts reduced 2% TDS rate.";
      break;
    case "CALL_CENTRE_OPERATIONS":
      standardRate = 2;
      summary = "Section 194J(1) Proviso: Business of call centre operations attracts 2% TDS rate.";
      break;
    case "CINEMATOGRAPHIC_FILM_ROYALTY":
      standardRate = 2;
      summary = "Section 194J(1)(II)(b): Cinematographic film sale/distribution royalty attracts 2% TDS rate.";
      break;
    case "PROFESSIONAL_SERVICES":
      standardRate = 10;
      summary = "Section 194J(1)(I): Professional fees (legal, medical, engineering, CA/CS, etc.) attracts 10% TDS.";
      break;
    case "OTHER_ROYALTY":
      standardRate = 10;
      summary = "Section 194J(1)(II): Standard royalty attracts 10% TDS rate.";
      break;
    case "NON_COMPETE_FEE":
      standardRate = 10;
      summary = "Section 194J(1)(III): Non-compete fees under Section 28(va) attracts 10% TDS.";
      break;
    case "DIRECTOR_REMUNERATION":
      standardRate = 10;
      summary = "Section 194J(1)(ba): Director remuneration/sitting fees attracts 10% TDS from first rupee (zero threshold).";
      break;
  }

  const tdsAmount = Math.round((paymentAmount * standardRate) / 100);

  return {
    category,
    isTdsApplicable: true,
    tdsRatePercent: standardRate,
    tdsAmount,
    netPayableToPayee: paymentAmount - tdsAmount,
    statutoryThreshold,
    cumulativeFyAmount,
    isPenalRateUnder206AA: false,
    legalProvisionSummary: summary,
  };
}

