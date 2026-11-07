/**
 * Feature 228: Senior Citizen Section 80TTB ₹50k Interest Deduction vs Section 80TTA ₹10k Matrix
 * Reference: Section 80TTB, Section 80TTA & Section 115BAC of Income Tax Act 1961.
 */

export interface InterestIncomeBreakdown {
  individualAgeYears: number;
  savingsBankAccountInterest: number;
  fixedDepositInterest: number;
  recurringDepositInterest: number;
  postOfficeSchemeInterest: number;
  taxRegime: "OLD_TAX_REGIME" | "NEW_TAX_REGIME";
}

export interface InterestTaxDeductionResult {
  isEligibleForDeduction: boolean;
  applicableSection: "SECTION_80TTB" | "SECTION_80TTA" | "NONE";
  isSeniorCitizen: boolean;
  statutoryMaxLimit: number; // ₹50k for 80TTB, ₹10k for 80TTA, 0 for New Regime
  totalGrossInterestIncome: number;
  eligibleInterestConsidered: number;
  approvedDeductionAmount: number;
  taxableInterestRemaining: number;
  taxSavedEstimateAt30Pct: number;
  regulatoryGuidance: string;
}

export function evaluateInterestDeduction80ttbVs80tta(
  input: InterestIncomeBreakdown
): InterestTaxDeductionResult {
  const {
    individualAgeYears,
    savingsBankAccountInterest,
    fixedDepositInterest,
    recurringDepositInterest,
    postOfficeSchemeInterest,
    taxRegime,
  } = input;

  const totalGrossInterest =
    savingsBankAccountInterest +
    fixedDepositInterest +
    recurringDepositInterest +
    postOfficeSchemeInterest;

  const isSenior = individualAgeYears >= 60;

  // Under New Tax Regime (Section 115BAC), Chapter VI-A deductions including 80TTA & 80TTB are barred
  if (taxRegime === "NEW_TAX_REGIME") {
    return {
      isEligibleForDeduction: false,
      applicableSection: "NONE",
      isSeniorCitizen: isSenior,
      statutoryMaxLimit: 0,
      totalGrossInterestIncome: totalGrossInterest,
      eligibleInterestConsidered: 0,
      approvedDeductionAmount: 0,
      taxableInterestRemaining: totalGrossInterest,
      taxSavedEstimateAt30Pct: 0,
      regulatoryGuidance:
        "New Tax Regime (Section 115BAC) active: Neither Section 80TTA nor Section 80TTB is permitted. Entire interest is taxed at concessional slab rates.",
    };
  }

  if (isSenior) {
    // Section 80TTB: All interest (Savings, FD, RD, Post Office) eligible up to ₹50,000
    const statutoryLimit = 50000;
    const eligibleAmount = totalGrossInterest;
    const approved = Math.min(eligibleAmount, statutoryLimit);
    const taxableRem = totalGrossInterest - approved;
    const taxSaved = Math.round(approved * 0.312);

    return {
      isEligibleForDeduction: approved > 0,
      applicableSection: "SECTION_80TTB",
      isSeniorCitizen: true,
      statutoryMaxLimit: statutoryLimit,
      totalGrossInterestIncome: totalGrossInterest,
      eligibleInterestConsidered: eligibleAmount,
      approvedDeductionAmount: approved,
      taxableInterestRemaining: taxableRem,
      taxSavedEstimateAt30Pct: taxSaved,
      regulatoryGuidance: `Senior Citizen Section 80TTB applied: Full ₹${approved.toLocaleString()} deducted across savings, FDs, and RDs (max ₹50,000 cap). Section 80TTA is superseded.`,
    };
  } else {
    // Section 80TTA: ONLY savings account interest eligible up to ₹10,000 (FDs and RDs excluded!)
    const statutoryLimit = 10000;
    const eligibleAmount = savingsBankAccountInterest;
    const approved = Math.min(eligibleAmount, statutoryLimit);
    const taxableRem = totalGrossInterest - approved;
    const taxSaved = Math.round(approved * 0.312);

    return {
      isEligibleForDeduction: approved > 0,
      applicableSection: "SECTION_80TTA",
      isSeniorCitizen: false,
      statutoryMaxLimit: statutoryLimit,
      totalGrossInterestIncome: totalGrossInterest,
      eligibleInterestConsidered: eligibleAmount,
      approvedDeductionAmount: approved,
      taxableInterestRemaining: taxableRem,
      taxSavedEstimateAt30Pct: taxSaved,
      regulatoryGuidance: `Section 80TTA applied for non-senior: ₹${approved.toLocaleString()} deducted on savings accounts only (max ₹10k). FDs/RDs of ₹${(fixedDepositInterest + recurringDepositInterest).toLocaleString()} are strictly excluded from 80TTA.`,
    };
  }
}

