/**
 * Feature 208: Sukanya Samriddhi Yojana (SSY) Higher Education 50% Partial Withdrawal Engine
 * Reference: Sukanya Samriddhi Account Rules 2019, Rule 8, Ministry of Finance.
 */

export interface SsyHigherEducationInput {
  girlAgeAtApplication: number; // Must be >= 18 years OR passed 10th standard
  hasPassed10thStandard: boolean;
  precedingFinancialYearClosingBalance: number;
  requestedWithdrawalAmount: number;
  hasConfirmedAdmissionOrFeeSlip: boolean;
  chosenPayoutMode: "LUMP_SUM_SINGLE" | "ANNUAL_INSTALLMENTS_5_YEARS";
}

export interface SsyHigherEducationResult {
  isWithdrawalPermitted: boolean;
  ageOrGradeCriteriaSatisfied: boolean;
  maxPermissibleWithdrawal: number; // Up to 50% of the preceding FY closing balance
  approvedWithdrawalAmount: number;
  remainingAccountBalance: number;
  annualInstallmentAmount: number; // If chosen 5 installments
  taxExemptionStatus: "EXEMPT_SECTION_10_11A" | "NOT_APPLICABLE";
  eligibilityNotes: string;
}

export function evaluateSsyHigherEducationWithdrawal(
  input: SsyHigherEducationInput
): SsyHigherEducationResult {
  const {
    girlAgeAtApplication,
    hasPassed10thStandard,
    precedingFinancialYearClosingBalance,
    requestedWithdrawalAmount,
    hasConfirmedAdmissionOrFeeSlip,
    chosenPayoutMode,
  } = input;

  // Criterion 1: Girl must have attained 18 years of age OR passed 10th standard
  const ageOrGradeSatisfied = girlAgeAtApplication >= 18 || hasPassed10thStandard;

  if (!ageOrGradeSatisfied) {
    return {
      isWithdrawalPermitted: false,
      ageOrGradeCriteriaSatisfied: false,
      maxPermissibleWithdrawal: 0,
      approvedWithdrawalAmount: 0,
      remainingAccountBalance: precedingFinancialYearClosingBalance,
      annualInstallmentAmount: 0,
      taxExemptionStatus: "NOT_APPLICABLE",
      eligibilityNotes:
        "Higher education partial withdrawal is barred until the girl child attains the age of 18 years OR passes 10th standard.",
    };
  }

  // Criterion 2: Documentary evidence of admission / fee slip required
  if (!hasConfirmedAdmissionOrFeeSlip) {
    return {
      isWithdrawalPermitted: false,
      ageOrGradeCriteriaSatisfied: true,
      maxPermissibleWithdrawal: 0,
      approvedWithdrawalAmount: 0,
      remainingAccountBalance: precedingFinancialYearClosingBalance,
      annualInstallmentAmount: 0,
      taxExemptionStatus: "NOT_APPLICABLE",
      eligibilityNotes:
        "Documentary proof of confirmed admission offer or official fee slip from educational institution is mandatory under SSY Rule 8.",
    };
  }

  // Maximum statutory withdrawal limit: 50% of balance at the credit of account at the end of preceding FY
  const maxCap = Math.round(precedingFinancialYearClosingBalance * 0.5);
  const approvedAmount = Math.min(requestedWithdrawalAmount, maxCap);
  const remainingBal = precedingFinancialYearClosingBalance - approvedAmount;

  const installmentAmount =
    chosenPayoutMode === "ANNUAL_INSTALLMENTS_5_YEARS"
      ? Math.round(approvedAmount / 5)
      : approvedAmount;

  return {
    isWithdrawalPermitted: true,
    ageOrGradeCriteriaSatisfied: true,
    maxPermissibleWithdrawal: maxCap,
    approvedWithdrawalAmount: approvedAmount,
    remainingAccountBalance: remainingBal,
    annualInstallmentAmount: installmentAmount,
    taxExemptionStatus: "EXEMPT_SECTION_10_11A",
    eligibilityNotes: `Approved for higher education! Up to 50% limit (₹${maxCap.toLocaleString()}) sanctioned. Payout mode: ${
      chosenPayoutMode === "ANNUAL_INSTALLMENTS_5_YEARS"
        ? `5 equal annual installments of ₹${installmentAmount.toLocaleString()}/yr`
        : "Lump sum single payout"
    }. 100% tax-free under Section 10(11A).`,
  };
}

