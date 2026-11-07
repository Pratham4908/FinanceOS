/**
 * Feature 220: Section 80QQB & Section 80RRB Royalties Tax Deduction Engine (₹3 Lakhs Cap)
 * Reference: Section 80QQB (book authors) & Section 80RRB (patents), Form 10CCE / 10CCD.
 */

export type RoyaltyIncomeType =
  | "AUTHORS_LITERARY_ARTISTIC_SCIENTIFIC_BOOKS" // Section 80QQB
  | "PATENT_REGISTERED_UNDER_PATENTS_ACT_1970" // Section 80RRB
  | "TEXTBOOK_GUIDES_JOURNALS_NEWSPAPERS"; // Barred under 80QQB

export interface RoyaltyDeductionInput {
  royaltyType: RoyaltyIncomeType;
  grossRoyaltyIncomeReceived: number;
  isLumpSumConsideration: boolean;
  bookSalesValue?: number; // If not lump sum, royalty is capped at 15% of the total value of books sold
  royaltyPercentageOnSales?: number;
  expensesIncurredEarningRoyalty?: number;
  hasForm10cceOr10ccdCertificate: boolean; // Mandatory statutory certificate
}

export interface RoyaltyDeductionResult {
  isEligible: boolean;
  applicableSection: "SECTION_80QQB" | "SECTION_80RRB" | "NONE";
  statutoryMaxCap: number; // ₹3,00,000 maximum ceiling
  grossRoyaltyEligibleBeforeCap: number;
  netSectionDeductionApproved: number;
  taxableRoyaltyRemaining: number;
  fifteenPercentSalesCapApplied: boolean;
  taxSavedEstimateAt30Pct: number;
  complianceReason: string;
}

const ROYALTY_STATUTORY_MAX_CAP = 300000; // ₹3 Lakhs statutory cap

export function calculateRoyaltyTaxDeduction(input: RoyaltyDeductionInput): RoyaltyDeductionResult {
  const {
    royaltyType,
    grossRoyaltyIncomeReceived,
    isLumpSumConsideration,
    bookSalesValue = 0,
    royaltyPercentageOnSales = 0,
    expensesIncurredEarningRoyalty = 0,
    hasForm10cceOr10ccdCertificate,
  } = input;

  // Validation 1: Textbooks, guides, journals, newspapers are explicitly excluded from Section 80QQB
  if (royaltyType === "TEXTBOOK_GUIDES_JOURNALS_NEWSPAPERS") {
    return {
      isEligible: false,
      applicableSection: "NONE",
      statutoryMaxCap: ROYALTY_STATUTORY_MAX_CAP,
      grossRoyaltyEligibleBeforeCap: 0,
      netSectionDeductionApproved: 0,
      taxableRoyaltyRemaining: grossRoyaltyIncomeReceived,
      fifteenPercentSalesCapApplied: false,
      taxSavedEstimateAt30Pct: 0,
      complianceReason:
        "Ineligible: Section 80QQB explicitly excludes royalties from textbooks, study guides, pamphlets, diaries, and newspapers.",
    };
  }

  // Validation 2: Form 10CCE / 10CCD is mandatory from publisher / patent authority
  if (!hasForm10cceOr10ccdCertificate) {
    return {
      isEligible: false,
      applicableSection: "NONE",
      statutoryMaxCap: ROYALTY_STATUTORY_MAX_CAP,
      grossRoyaltyEligibleBeforeCap: 0,
      netSectionDeductionApproved: 0,
      taxableRoyaltyRemaining: grossRoyaltyIncomeReceived,
      fifteenPercentSalesCapApplied: false,
      taxSavedEstimateAt30Pct: 0,
      complianceReason:
        "Ineligible: Certificate in Form 10CCE (for books) or Form 10CCD (for patents) verified by payer is mandatory under Rule 29A.",
    };
  }

  const section =
    royaltyType === "AUTHORS_LITERARY_ARTISTIC_SCIENTIFIC_BOOKS" ? "SECTION_80QQB" : "SECTION_80RRB";

  // If Section 80QQB and NOT a lump sum consideration, royalty is restricted to 15% of the book sales value
  let eligibleRoyalty = grossRoyaltyIncomeReceived;
  let is15PctCapApplied = false;

  if (section === "SECTION_80QQB" && !isLumpSumConsideration && bookSalesValue > 0) {
    const max15PctAllowance = Math.round(bookSalesValue * 0.15);
    if (grossRoyaltyIncomeReceived > max15PctAllowance) {
      eligibleRoyalty = max15PctAllowance;
      is15PctCapApplied = true;
    }
  }

  // Net royalty income after deducting actual incurred expenses
  const netIncome = Math.max(0, eligibleRoyalty - expensesIncurredEarningRoyalty);

  // Deduction is lower of net income or ₹3,00,000 statutory cap
  const approvedDeduction = Math.min(netIncome, ROYALTY_STATUTORY_MAX_CAP);
  const taxableRemaining = Math.max(0, grossRoyaltyIncomeReceived - expensesIncurredEarningRoyalty - approvedDeduction);
  const taxSaved = Math.round(approvedDeduction * 0.312); // ~31.2% tax saved with cess

  return {
    isEligible: true,
    applicableSection: section,
    statutoryMaxCap: ROYALTY_STATUTORY_MAX_CAP,
    grossRoyaltyEligibleBeforeCap: eligibleRoyalty,
    netSectionDeductionApproved: approvedDeduction,
    taxableRoyaltyRemaining: taxableRemaining,
    fifteenPercentSalesCapApplied: is15PctCapApplied,
    taxSavedEstimateAt30Pct: taxSaved,
    complianceReason: `Deduction of ₹${approvedDeduction.toLocaleString()} approved under ${section} (capped at ₹3 Lakh statutory limit).${
      is15PctCapApplied ? " Note: 15% sales price cap applied." : ""
    }`,
  };
}

