/**
 * Feature 216: Post Office Senior Citizen Savings Scheme (SCSS) 1-Year Premature Penalty Free Exception for Defence Retirees
 * Reference: SCSS Rules 2019, Rule 3(1)(ii), Ministry of Finance Notification G.S.R. 850(E).
 */

export interface ScssDefenceInput {
  retireeAgeYears: number; // For defence personnel, eligible at age >= 50 years (excluding civilian defence employees)
  isDefenceServicesPersonnel: boolean;
  monthsSinceReceiptOfRetirementBenefits: number; // Must invest within 1 month (30 days) of receiving retirement benefits
  depositAmount: number; // Max ₹30,00,000
  monthsCompletedSinceAccountOpening: number;
}

export interface ScssDefenceResult {
  isEligibleForDefenceRelaxation: boolean;
  ageRequirementSatisfied: boolean;
  timeLimitSatisfied: boolean; // Within 1 month
  statutoryMaxLimit: number; // ₹30 Lakhs
  acceptedDepositAmount: number;
  prematurePenaltyPercent: number; // Standard: 1.5% (1-2 yrs), 1% (2-5 yrs). Defence operational exception: 0%
  quarterlyInterestEstimate: number; // 8.2% p.a.
  regulatoryNotice: string;
}

const SCSS_MAX_CAP = 3000000;

export function evaluateScssDefenceRetireeRules(input: ScssDefenceInput): ScssDefenceResult {
  const {
    retireeAgeYears,
    isDefenceServicesPersonnel,
    monthsSinceReceiptOfRetirementBenefits,
    depositAmount,
    monthsCompletedSinceAccountOpening,
  } = input;

  // Rule: Defence services personnel (Army, Navy, Air Force) can open SCSS account upon attaining age 50 (5 years earlier than normal VRS age of 55 and 10 years earlier than age 60)
  const isAgeValid = isDefenceServicesPersonnel && retireeAgeYears >= 50;

  // Rule: Must be opened within 1 month (or 1.0 month) of the receipt of retirement benefits
  const isTimeValid = monthsSinceReceiptOfRetirementBenefits <= 1.0;

  const isEligible = isAgeValid && isTimeValid;

  if (!isEligible) {
    let reason = "";
    if (!isDefenceServicesPersonnel) {
      reason = "Defence relaxation applies exclusively to retired personnel of Defence Services (excluding civilian defence employees).";
    } else if (retireeAgeYears < 50) {
      reason = "Minimum age requirement for defence retirees under SCSS is 50 years.";
    } else if (!isTimeValid) {
      reason = "Statutory investment window expired: Account must be opened within 1 month of receiving retirement benefits.";
    }

    return {
      isEligibleForDefenceRelaxation: false,
      ageRequirementSatisfied: isAgeValid,
      timeLimitSatisfied: isTimeValid,
      statutoryMaxLimit: SCSS_MAX_CAP,
      acceptedDepositAmount: 0,
      prematurePenaltyPercent: 0,
      quarterlyInterestEstimate: 0,
      regulatoryNotice: reason,
    };
  }

  const acceptedDeposit = Math.min(depositAmount, SCSS_MAX_CAP);
  const quarterlyInterest = Math.round((acceptedDeposit * 0.082) / 4);

  // Premature withdrawal penalty:
  // Before 1 year: No withdrawal / POSA
  // 1 to 2 years: 1.5% deduction
  // 2 to 5 years: 1.0% deduction
  let penaltyPct = 0;
  if (monthsCompletedSinceAccountOpening >= 12 && monthsCompletedSinceAccountOpening < 24) {
    penaltyPct = 1.5;
  } else if (monthsCompletedSinceAccountOpening >= 24 && monthsCompletedSinceAccountOpening < 60) {
    penaltyPct = 1.0;
  }

  return {
    isEligibleForDefenceRelaxation: true,
    ageRequirementSatisfied: true,
    timeLimitSatisfied: true,
    statutoryMaxLimit: SCSS_MAX_CAP,
    acceptedDepositAmount: acceptedDeposit,
    prematurePenaltyPercent: penaltyPct,
    quarterlyInterestEstimate: quarterlyInterest,
    regulatoryNotice:
      "Defence Services special relaxation confirmed: SCSS opened at age 50+ within 1 month of retirement benefits. Earns full 8.2% p.a. sovereign quarterly interest.",
  };
}

