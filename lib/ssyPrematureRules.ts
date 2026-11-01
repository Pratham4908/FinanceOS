/**
 * Feature 188: Sukanya Samriddhi Yojana (SSY) Premature Closure Exceptions & Marriage Rule
 * Reference: Sukanya Samriddhi Account Rules 2019, Department of Posts / Ministry of Finance.
 */

export type SsyClosureReason =
  | "MATURITY_21_YEARS"
  | "MARRIAGE_AFTER_18"
  | "DEATH_OF_GIRL_CHILD"
  | "COMPASSIONATE_MEDICAL_OR_GUARDIAN_DEATH"
  | "VOLUNTARY_DISCRETIONARY";

export interface SsyClosureInput {
  yearsSinceOpening: number;
  girlAgeAtClosure: number;
  closureReason: SsyClosureReason;
  accumulatedBalance: number;
  contractRate: number; // e.g. 8.2% p.a.
  posaRate?: number; // 4.0% p.a.
}

export interface SsyClosureResult {
  isClosurePermitted: boolean;
  closureCategory: "PERMITTED_FULL_INTEREST" | "PERMITTED_COMPASSIONATE" | "REJECTED_UNAUTHORIZED";
  finalPayableAmount: number;
  interestApplicableRate: number;
  taxExemptionStatus: "EXEMPT_SECTION_10_11A" | "TAXABLE_POSA" | "NOT_APPLICABLE";
  eligibilityNotes: string;
}

export function evaluateSsyPrematureClosure(input: SsyClosureInput): SsyClosureResult {
  const {
    yearsSinceOpening,
    girlAgeAtClosure,
    closureReason,
    accumulatedBalance,
    contractRate,
    posaRate = 4.0,
  } = input;

  // Case 1: Standard 21-Year Maturity
  if (closureReason === "MATURITY_21_YEARS" || yearsSinceOpening >= 21) {
    return {
      isClosurePermitted: true,
      closureCategory: "PERMITTED_FULL_INTEREST",
      finalPayableAmount: accumulatedBalance,
      interestApplicableRate: contractRate,
      taxExemptionStatus: "EXEMPT_SECTION_10_11A",
      eligibilityNotes: "Full 21-year maturity reached. Principal and accrued interest 100% tax-free under Section 10(11A).",
    };
  }

  // Case 2: Death of the Account Holder (Girl Child)
  if (closureReason === "DEATH_OF_GIRL_CHILD") {
    return {
      isClosurePermitted: true,
      closureCategory: "PERMITTED_FULL_INTEREST",
      finalPayableAmount: accumulatedBalance,
      interestApplicableRate: contractRate,
      taxExemptionStatus: "EXEMPT_SECTION_10_11A",
      eligibilityNotes: "Account closed immediately upon demise of account holder. Full SSY interest payable up to date of death to nominee/guardian.",
    };
  }

  // Case 3: Marriage after attaining age 18
  if (closureReason === "MARRIAGE_AFTER_18") {
    if (girlAgeAtClosure < 18) {
      return {
        isClosurePermitted: false,
        closureCategory: "REJECTED_UNAUTHORIZED",
        finalPayableAmount: 0,
        interestApplicableRate: 0,
        taxExemptionStatus: "NOT_APPLICABLE",
        eligibilityNotes: "Marriage closure rejected: Girl child has not attained the legal age of 18 years.",
      };
    }
    return {
      isClosurePermitted: true,
      closureCategory: "PERMITTED_FULL_INTEREST",
      finalPayableAmount: accumulatedBalance,
      interestApplicableRate: contractRate,
      taxExemptionStatus: "EXEMPT_SECTION_10_11A",
      eligibilityNotes: "Marriage after age 18 verified. Full balance with full SSY interest paid out tax-free.",
    };
  }

  // Case 4: Extreme Compassionate Grounds (Life-threatening disease or Death of Guardian)
  if (closureReason === "COMPASSIONATE_MEDICAL_OR_GUARDIAN_DEATH") {
    if (yearsSinceOpening < 5) {
      return {
        isClosurePermitted: false,
        closureCategory: "REJECTED_UNAUTHORIZED",
        finalPayableAmount: 0,
        interestApplicableRate: 0,
        taxExemptionStatus: "NOT_APPLICABLE",
        eligibilityNotes: "Compassionate closure requires a minimum mandatory lock-in of 5 complete years from account opening.",
      };
    }
    return {
      isClosurePermitted: true,
      closureCategory: "PERMITTED_COMPASSIONATE",
      finalPayableAmount: accumulatedBalance,
      interestApplicableRate: contractRate,
      taxExemptionStatus: "EXEMPT_SECTION_10_11A",
      eligibilityNotes: "Compassionate grounds approved after 5 completed years. Full interest rate honored.",
    };
  }

  // Case 5: Voluntary / Discretionary closure not covered by statutory exceptions
  return {
    isClosurePermitted: false,
    closureCategory: "REJECTED_UNAUTHORIZED",
    finalPayableAmount: 0,
    interestApplicableRate: 0,
    taxExemptionStatus: "NOT_APPLICABLE",
    eligibilityNotes: "Discretionary premature withdrawal is strictly prohibited under SSY Rules 2019.",
  };
}
