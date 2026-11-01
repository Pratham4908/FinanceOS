/**
 * Feature 195: Senior Citizen Form 15H vs Non-Senior Form 15G Zero-TDS Sentinel
 * Reference: Section 197A of Income Tax Act 1961, Rule 29C of Income Tax Rules.
 */

export interface Form15DeclarationInput {
  ageYears: number;
  isResidentIndividualOrHuf: boolean;
  estimatedTotalTaxableIncome: number; // After all deductions
  estimatedInterestOrSpecifiedIncome: number; // Aggregate interest income in FY
  hasValidPan: boolean;
  applicableBasicExemptionLimit?: number; // e.g. ₹2,50,000 / ₹3,00,000 (New Regime)
}

export interface Form15DeclarationResult {
  formType: "FORM_15G" | "FORM_15H" | "NOT_ELIGIBLE";
  isEligibleToSubmit: boolean;
  rejectionReasons: string[];
  basicExemptionThreshold: number;
  seniorCitizenPrivilegeApplied: boolean;
  guidanceMessage: string;
}

export function evaluateForm15g15hEligibility(
  input: Form15DeclarationInput
): Form15DeclarationResult {
  const {
    ageYears,
    isResidentIndividualOrHuf,
    estimatedTotalTaxableIncome,
    estimatedInterestOrSpecifiedIncome,
    hasValidPan,
    applicableBasicExemptionLimit = 300000,
  } = input;

  const rejectionReasons: string[] = [];

  // Validation 1: Must be resident individual or HUF (non-residents / companies strictly ineligible)
  if (!isResidentIndividualOrHuf) {
    rejectionReasons.push("NRIs and corporate entities cannot submit Form 15G/15H (only resident individuals/HUFs).");
  }

  // Validation 2: Valid PAN is mandatory under Section 206AA
  if (!hasValidPan) {
    rejectionReasons.push("Valid 10-character PAN is mandatory. Without PAN, declaration is invalid and 20% TDS applies.");
  }

  // Determine Form Type based on age
  const isSenior = ageYears >= 60;
  const formType = isSenior ? "FORM_15H" : "FORM_15G";
  const seniorExemptionLimit = ageYears >= 80 ? 500000 : 300000;
  const exemptionLimit = isSenior ? seniorExemptionLimit : applicableBasicExemptionLimit;

  // Rule A: Estimated final tax liability must be ZERO for both 15G and 15H
  if (estimatedTotalTaxableIncome > 0) {
    rejectionReasons.push(
      `Estimated tax liability on total income is ₹${estimatedTotalTaxableIncome.toLocaleString()}. Tax must be NIL to submit ${formType}.`
    );
  }

  // Rule B (Crucial distinction):
  // For Form 15G (Non-senior): Total specified interest income CANNOT exceed basic exemption limit!
  // For Form 15H (Senior Citizen): Condition B does NOT apply! Even if interest > basic exemption limit,
  // 15H can be submitted as long as net tax liability is zero (due to rebates/deductions)!
  let seniorPrivilege = false;
  if (!isSenior) {
    if (estimatedInterestOrSpecifiedIncome > exemptionLimit) {
      rejectionReasons.push(
        `For Form 15G, total interest income (₹${estimatedInterestOrSpecifiedIncome.toLocaleString()}) cannot exceed basic exemption limit of ₹${exemptionLimit.toLocaleString()}.`
      );
    }
  } else {
    // Senior citizen privilege
    if (estimatedInterestOrSpecifiedIncome > exemptionLimit && estimatedTotalTaxableIncome === 0) {
      seniorPrivilege = true;
    }
  }

  const isEligible = rejectionReasons.length === 0;

  let guidanceMessage = "";
  if (isEligible) {
    if (isSenior) {
      guidanceMessage = `Eligible to submit Form 15H. Senior Citizen privilege: Zero TDS granted across all banks/institutions.${seniorPrivilege ? " Interest exceeds basic exemption but zero tax holds valid." : ""}`;
    } else {
      guidanceMessage = `Eligible to submit Form 15G. Both conditions satisfied: Nil estimated tax and interest within ₹${exemptionLimit.toLocaleString()} limit.`;
    }
  } else {
    guidanceMessage = `Ineligible for ${formType}: ${rejectionReasons.join("; ")}`;
  }

  return {
    formType: isEligible ? formType : "NOT_ELIGIBLE",
    isEligibleToSubmit: isEligible,
    rejectionReasons,
    basicExemptionThreshold: exemptionLimit,
    seniorCitizenPrivilegeApplied: seniorPrivilege,
    guidanceMessage,
  };
}
