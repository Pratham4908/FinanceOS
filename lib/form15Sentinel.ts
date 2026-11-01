export interface TaxpayerProfile {
  age: number;
  totalAnnualFixedDepositInterestInr: number; // e.g. ₹65,000
  totalOtherIncomeInr: number; // salary, business, pension, rental
  estimatedTotalGrossIncomeInr?: number;
}

export interface Form15EligibilityReport {
  isSeniorCitizen: boolean; // age >= 60
  applicableForm: "Form 15H" | "Form 15G" | "Not Eligible (Taxable Income Exceeds Limit)";
  isEligibleForZeroTds: boolean;
  totalAnnualInterestInr: number;
  tdsThresholdForCategoryInr: number; // ₹50k for seniors, ₹40k for non-seniors
  potentialTdsDeductedByBanksInr: number; // 10% of interest under Sec 194A
  submissionDeadline: string; // "30th April of the Financial Year"
  recommendation: string;
}

/**
 * Evaluates Form 15G / 15H Eligibility to prevent unnecessary 10% TDS deduction on Bank FDs.
 */
export function evaluateForm15Eligibility(profile: TaxpayerProfile): Form15EligibilityReport {
  const age = Math.max(0, profile.age);
  const isSenior = age >= 60;
  const interest = Math.max(0, profile.totalAnnualFixedDepositInterestInr);
  const other = Math.max(0, profile.totalOtherIncomeInr);
  const totalIncome = (profile.estimatedTotalGrossIncomeInr ?? (interest + other));

  // TDS Deduction thresholds under Section 194A:
  // Senior citizens: ₹50,000
  // Non-seniors: ₹40,000
  const tdsThreshold = isSenior ? 50000 : 40000;
  const potentialTds = interest > tdsThreshold ? Math.round(interest * 0.10) : 0;

  // Form 15H (Seniors):
  // Eligible if total tax liability on estimated total income is NIL (income can exceed basic exemption if tax is 0 via rebates/deductions)
  // Form 15G (Non-seniors):
  // Condition 1: Final tax on total income must be NIL
  // Condition 2: Total interest income itself must NOT exceed basic exemption limit (₹2.5L / ₹3L)
  let isEligible = false;
  let formName: Form15EligibilityReport["applicableForm"] = "Not Eligible (Taxable Income Exceeds Limit)";

  if (isSenior) {
    if (totalIncome <= 700000) {
      isEligible = true;
      formName = "Form 15H";
    }
  } else {
    // Non-senior: Total income <= 7,00,000 AND interest <= 3,00,000
    if (totalIncome <= 700000 && interest <= 300000) {
      isEligible = true;
      formName = "Form 15G";
    }
  }

  const rec = isEligible
    ? `Submit ${formName} online to your bank before April 30th to save ₹${potentialTds.toLocaleString("en-IN")} in TDS!`
    : "Taxable income exceeds threshold. Bank will deduct 10% TDS under Sec 194A.";

  return {
    isSeniorCitizen: isSenior,
    applicableForm: formName,
    isEligibleForZeroTds: isEligible,
    totalAnnualInterestInr: interest,
    tdsThresholdForCategoryInr: tdsThreshold,
    potentialTdsDeductedByBanksInr: potentialTds,
    submissionDeadline: "30th April of the Financial Year",
    recommendation: rec,
  };
}

