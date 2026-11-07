/**
 * Feature 213: Section 80GGB & 80GGC Political Party Contribution 100% Tax Deduction Shield
 * Reference: Section 80GGB, Section 80GGC, Section 29A of Representation of the People Act 1951.
 */

export type ContributorTaxpayerType = "INDIAN_COMPANY" | "INDIVIDUAL_OR_HUF_OR_FIRM";

export interface PoliticalContributionInput {
  contributorType: ContributorTaxpayerType;
  contributionAmount: number;
  paymentMode: "ELECTRONIC_BANK_TRANSFER" | "ACCOUNT_PAYEE_CHEQUE" | "DEMAND_DRAFT" | "CASH";
  isRegisteredPoliticalPartyOrElectoralTrust: boolean; // Section 29A registered
}

export interface PoliticalContributionResult {
  isDeductionAllowed: boolean;
  applicableSection: "SECTION_80GGB" | "SECTION_80GGC" | "NONE";
  statutoryDeductionPercentage: number; // 100%
  eligibleDeductionAmount: number;
  taxSavedEstimateAt30Pct: number;
  isCashDonationDisqualified: boolean;
  complianceVerdict: string;
}

export function evaluatePoliticalContributionDeduction(
  input: PoliticalContributionInput
): PoliticalContributionResult {
  const {
    contributorType,
    contributionAmount,
    paymentMode,
    isRegisteredPoliticalPartyOrElectoralTrust,
  } = input;

  const section = contributorType === "INDIAN_COMPANY" ? "SECTION_80GGB" : "SECTION_80GGC";

  // Rule 1: STRICT CASH EMBARGO under Section 80GGB / 80GGC:
  // "no deduction shall be allowed under this section in respect of any sum contributed by way of cash."
  if (paymentMode === "CASH") {
    return {
      isDeductionAllowed: false,
      applicableSection: "NONE",
      statutoryDeductionPercentage: 0,
      eligibleDeductionAmount: 0,
      taxSavedEstimateAt30Pct: 0,
      isCashDonationDisqualified: true,
      complianceVerdict:
        "CRITICAL DISQUALIFICATION: Political contributions in CASH are 100% prohibited from tax deduction under Section 80GGB/80GGC.",
    };
  }

  // Rule 2: Must be a political party registered under Section 29A of the Representation of the People Act, 1951, or an approved Electoral Trust
  if (!isRegisteredPoliticalPartyOrElectoralTrust) {
    return {
      isDeductionAllowed: false,
      applicableSection: "NONE",
      statutoryDeductionPercentage: 0,
      eligibleDeductionAmount: 0,
      taxSavedEstimateAt30Pct: 0,
      isCashDonationDisqualified: false,
      complianceVerdict:
        "Donee party is not registered under Section 29A of the Representation of the People Act 1951 or is not an approved Electoral Trust.",
    };
  }

  // 100% statutory deduction of the full contribution amount
  const taxSaved = Math.round(contributionAmount * 0.312); // ~31.2% tax rate with cess

  return {
    isDeductionAllowed: true,
    applicableSection: section,
    statutoryDeductionPercentage: 100,
    eligibleDeductionAmount: contributionAmount,
    taxSavedEstimateAt30Pct: taxSaved,
    isCashDonationDisqualified: false,
    complianceVerdict: `100% tax deduction of ₹${contributionAmount.toLocaleString()} approved under ${section} via banking channel. Estimated tax saved: ₹${taxSaved.toLocaleString()}.`,
  };
}

