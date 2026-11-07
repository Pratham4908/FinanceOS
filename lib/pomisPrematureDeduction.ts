/**
 * Feature 212: Post Office Monthly Income Scheme (POMIS) Premature Encashment Deduction Penalty
 * Reference: Post Office Monthly Income Account Rules 2019, Department of Posts.
 */

export interface PomisPrematureInput {
  depositAmount: number;
  monthsCompleted: number; // 5-year tenure (60 months)
  monthlyInterestPayableRatePercent?: number; // 7.4% p.a.
}

export interface PomisPrematureResult {
  isPrematureAllowed: boolean;
  mandatoryLockinPeriodMonths: number; // 12 months (1 year)
  penaltyDeductionPercent: number; // 2% (1-3 yrs), 1% (3-5 yrs), 0% (maturity)
  principalDeductionAmount: number;
  netPayoutToDepositor: number;
  statusBadge: "BLOCKED_1_YEAR_LOCK" | "PENALTY_2_PCT" | "PENALTY_1_PCT" | "MATURED_FULL_PRINCIPAL";
  regulatorySummary: string;
}

export function evaluatePomisPrematureEncashment(input: PomisPrematureInput): PomisPrematureResult {
  const { depositAmount, monthsCompleted } = input;

  // Case 1: First 12 months (1 year) lock-in: No premature closure permitted under any circumstances
  if (monthsCompleted < 12) {
    return {
      isPrematureAllowed: false,
      mandatoryLockinPeriodMonths: 12,
      penaltyDeductionPercent: 0,
      principalDeductionAmount: 0,
      netPayoutToDepositor: depositAmount,
      statusBadge: "BLOCKED_1_YEAR_LOCK",
      regulatorySummary:
        "Premature withdrawal strictly barred before completion of 1 year (12 months) from deposit date under POMIS Rules 2019.",
    };
  }

  // Case 2: Full 5-Year Maturity (60 months)
  if (monthsCompleted >= 60) {
    return {
      isPrematureAllowed: true,
      mandatoryLockinPeriodMonths: 0,
      penaltyDeductionPercent: 0,
      principalDeductionAmount: 0,
      netPayoutToDepositor: depositAmount,
      statusBadge: "MATURED_FULL_PRINCIPAL",
      regulatorySummary:
        "Account completed full 5-year maturity term. Entire original principal refunded with 0% penalty.",
    };
  }

  // Case 3: Between 1 year and 3 years (12 to 36 months) -> 2% deduction from principal!
  if (monthsCompleted >= 12 && monthsCompleted < 36) {
    const penaltyPct = 2.0;
    const deduction = Math.round((depositAmount * penaltyPct) / 100);
    return {
      isPrematureAllowed: true,
      mandatoryLockinPeriodMonths: 0,
      penaltyDeductionPercent: penaltyPct,
      principalDeductionAmount: deduction,
      netPayoutToDepositor: depositAmount - deduction,
      statusBadge: "PENALTY_2_PCT",
      regulatorySummary: `Closed between 1 and 3 years: A penalty of 2% (₹${deduction.toLocaleString()}) is deducted from original principal deposit.`,
    };
  }

  // Case 4: Between 3 years and 5 years (36 to 60 months) -> 1% deduction from principal!
  const penaltyPct = 1.0;
  const deduction = Math.round((depositAmount * penaltyPct) / 100);
  return {
    isPrematureAllowed: true,
    mandatoryLockinPeriodMonths: 0,
    penaltyDeductionPercent: penaltyPct,
    principalDeductionAmount: deduction,
    netPayoutToDepositor: depositAmount - deduction,
    statusBadge: "PENALTY_1_PCT",
    regulatorySummary: `Closed between 3 and 5 years: A deduction of 1% (₹${deduction.toLocaleString()}) is penalized from the principal deposit.`,
  };
}

