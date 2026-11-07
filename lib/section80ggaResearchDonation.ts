/**
 * Feature 209: Section 80GGA 100% Tax Deduction for Scientific Research & Rural Development
 * Reference: Section 80GGA of Income Tax Act 1961.
 */

export type ResearchDonationTarget =
  | "APPROVED_SCIENTIFIC_RESEARCH_ASSOCIATION"
  | "APPROVED_COLLEGE_OR_UNIVERSITY_RESEARCH"
  | "APPROVED_SOCIAL_OR_STATISTICAL_RESEARCH"
  | "APPROVED_RURAL_DEVELOPMENT_FUND"
  | "NATIONAL_URBAN_POVERTY_ERADICATION_FUND"
  | "UNAPPROVED_ENTITY";

export interface Section80ggaInput {
  hasBusinessOrProfessionalIncome: boolean; // Section 80GGA is strictly for taxpayers with NO business income (PGBP)
  donationAmount: number;
  paymentMode: "ELECTRONIC_BANK_TRANSFER" | "ACCOUNT_PAYEE_CHEQUE" | "CASH";
  targetInstitution: ResearchDonationTarget;
  isInstitutionApprovalValidInFy: boolean; // Section 35(1) / Section 35CCA approval
}

export interface Section80ggaResult {
  isDeductionAllowed: boolean;
  statutoryDeductionPercentage: number; // 100% deduction
  eligibleDeductionAmount: number;
  taxSavedEstimateAt30Pct: number;
  ineligibilityReason?: string;
  complianceVerdict: string;
}

const SECTION_80GGA_CASH_MAX_LIMIT = 2000; // Max ₹2,000 in cash under Section 80GGA(2A)

export function calculateSection80ggaDeduction(input: Section80ggaInput): Section80ggaResult {
  const {
    hasBusinessOrProfessionalIncome,
    donationAmount,
    paymentMode,
    targetInstitution,
    isInstitutionApprovalValidInFy,
  } = input;

  // Condition 1: Must NOT have any business or professional income (PGBP).
  // If taxpayer has PGBP income, they must claim research expenses under Section 35, NOT Section 80GGA!
  if (hasBusinessOrProfessionalIncome) {
    return {
      isDeductionAllowed: false,
      statutoryDeductionPercentage: 0,
      eligibleDeductionAmount: 0,
      taxSavedEstimateAt30Pct: 0,
      ineligibilityReason:
        "Taxpayers having income from business or profession (PGBP) are strictly barred from Section 80GGA. (Business taxpayers must claim under Section 35).",
      complianceVerdict: "Deduction rejected due to PGBP business income.",
    };
  }

  // Condition 2: Target institution must be approved under Section 35(1)(ii)/(iii) or Section 35CCA
  if (targetInstitution === "UNAPPROVED_ENTITY" || !isInstitutionApprovalValidInFy) {
    return {
      isDeductionAllowed: false,
      statutoryDeductionPercentage: 0,
      eligibleDeductionAmount: 0,
      taxSavedEstimateAt30Pct: 0,
      ineligibilityReason:
        "Donee institution is not approved by Central Government under Section 35(1) or Section 35CCA for the relevant FY.",
      complianceVerdict: "Deduction rejected due to unapproved donee.",
    };
  }

  // Condition 3: Cash limit under Section 80GGA(2A) -> No deduction if cash exceeds ₹2,000!
  if (paymentMode === "CASH" && donationAmount > SECTION_80GGA_CASH_MAX_LIMIT) {
    return {
      isDeductionAllowed: false,
      statutoryDeductionPercentage: 0,
      eligibleDeductionAmount: 0,
      taxSavedEstimateAt30Pct: 0,
      ineligibilityReason: `Under Section 80GGA(2A), no deduction is allowable for any donation exceeding ₹${SECTION_80GGA_CASH_MAX_LIMIT} paid in cash.`,
      complianceVerdict: "Deduction disallowed: Cash donation exceeds ₹2,000 statutory limit.",
    };
  }

  // 100% deduction of donation amount
  const taxSaved = Math.round(donationAmount * 0.312); // ~31.2% effective rate with 4% cess

  return {
    isDeductionAllowed: true,
    statutoryDeductionPercentage: 100,
    eligibleDeductionAmount: donationAmount,
    taxSavedEstimateAt30Pct: taxSaved,
    complianceVerdict: `100% tax deduction of ₹${donationAmount.toLocaleString()} approved under Section 80GGA for scientific/rural research. Estimated tax saved: ₹${taxSaved.toLocaleString()}.`,
  };
}

