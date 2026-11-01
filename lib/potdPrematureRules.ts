/**
 * Feature 186: Post Office Time Deposit (POTD) 5-Year Lock-in & Premature Penalty Rule
 * Reference: National Savings Time Deposit Scheme, Post Office Savings Bank Rules, Section 80C(5).
 */

export interface PotdPrematureInput {
  depositAmount: number;
  tenorYears: 1 | 2 | 3 | 5;
  claimed80C: boolean; // Applicable only to 5-year POTD
  monthsCompleted: number;
  contractRate: number; // e.g. 7.5% p.a.
  posaRate?: number; // Post Office Savings Account rate, defaults to 4.0%
  completedTenorRate?: number; // Applicable POTD rate for completed years if > 1 year
}

export interface PotdPrematureResult {
  isPermitted: boolean;
  lockinPeriodMonths: number;
  effectiveInterestRate: number;
  penaltyPercentage: number;
  interestEarned: number;
  grossRedemptionAmount: number;
  is80CReversed: boolean;
  clawbackTaxableAmount: number;
  statusBadge: "BLOCKED" | "POSA_PENALTY" | "TENOR_PENALTY" | "MATURED";
  ruleSummary: string;
}

export function evaluatePotdPrematureWithdrawal(input: PotdPrematureInput): PotdPrematureResult {
  const {
    depositAmount,
    tenorYears,
    claimed80C,
    monthsCompleted,
    contractRate,
    posaRate = 4.0,
    completedTenorRate = 6.9,
  } = input;

  const totalTenorMonths = tenorYears * 12;

  // Case 1: Premature withdrawal strictly prohibited before 6 months
  if (monthsCompleted < 6) {
    return {
      isPermitted: false,
      lockinPeriodMonths: 6,
      effectiveInterestRate: 0,
      penaltyPercentage: contractRate,
      interestEarned: 0,
      grossRedemptionAmount: depositAmount,
      is80CReversed: false,
      clawbackTaxableAmount: 0,
      statusBadge: "BLOCKED",
      ruleSummary:
        "Premature withdrawal strictly barred before 6 months from deposit date under POSB Rules.",
    };
  }

  // Case 2: Full maturity
  if (monthsCompleted >= totalTenorMonths) {
    const interest = Math.round(depositAmount * (contractRate / 100) * tenorYears);
    return {
      isPermitted: true,
      lockinPeriodMonths: 0,
      effectiveInterestRate: contractRate,
      penaltyPercentage: 0,
      interestEarned: interest,
      grossRedemptionAmount: depositAmount + interest,
      is80CReversed: false,
      clawbackTaxableAmount: 0,
      statusBadge: "MATURED",
      ruleSummary: "Deposit completed full term. Full contracted interest accrued without penalty.",
    };
  }

  // Case 3: Between 6 months and 12 months -> Only POSA simple interest rate payable
  if (monthsCompleted >= 6 && monthsCompleted < 12) {
    const yearsFraction = monthsCompleted / 12;
    const interest = Math.round(depositAmount * (posaRate / 100) * yearsFraction);
    const penalty = Number((contractRate - posaRate).toFixed(2));
    const is80CReversed = claimed80C && tenorYears === 5;

    return {
      isPermitted: true,
      lockinPeriodMonths: 0,
      effectiveInterestRate: posaRate,
      penaltyPercentage: penalty,
      interestEarned: interest,
      grossRedemptionAmount: depositAmount + interest,
      is80CReversed,
      clawbackTaxableAmount: is80CReversed ? depositAmount : 0,
      statusBadge: "POSA_PENALTY",
      ruleSummary:
        "Closed between 6 and 12 months: Only POSA rate (4.0% p.a.) is paid. All POTD yield forfeited.",
    };
  }

  // Case 4: Closed after 1 year before full term -> Completed years rate minus 2% penalty
  const effectiveRate = Math.max(0, Number((completedTenorRate - 2.0).toFixed(2)));
  const yearsCompletedFraction = monthsCompleted / 12;
  const interest = Math.round(depositAmount * (effectiveRate / 100) * yearsCompletedFraction);
  const penalty = 2.0;
  const is80CReversed = claimed80C && tenorYears === 5;

  return {
    isPermitted: true,
    lockinPeriodMonths: 0,
    effectiveInterestRate: effectiveRate,
    penaltyPercentage: penalty,
    interestEarned: interest,
    grossRedemptionAmount: depositAmount + interest,
    is80CReversed,
    clawbackTaxableAmount: is80CReversed ? depositAmount : 0,
    statusBadge: "TENOR_PENALTY",
    ruleSummary: `Closed after 1 yr: Penalized 2% below completed tenor rate (${completedTenorRate}% - 2% = ${effectiveRate}%). ${
      is80CReversed ? "Prior Sec 80C deduction clawed back as taxable income!" : ""
    }`,
  };
}
