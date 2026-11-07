/**
 * Feature 242: Sukanya Samriddhi Yojana (SSY) Default Account Revival & ₹50 Penalty Rule
 * Reference: Sukanya Samriddhi Account Rules 2019, Rule 4(3) & Rule 7, MOF Notifications.
 */

export interface SsyDefaultRevivalInput {
  currentAccountBalance: number;
  yearsOfDefaultCount: number; // e.g. 3 years missed
  yearsCompletedSinceAccountOpening: number; // Must be < 15 years to revive
  proposedCurrentYearDepositAmount: number; // Deposit for current year
  applicableInterestRatePercent?: number; // 8.2% p.a.
}

export interface SsyDefaultRevivalResult {
  isRevivalPermitted: boolean;
  statutoryFifteenYearWindowSatisfied: boolean;
  yearsInDefault: number;
  statutoryPenaltyPerDefaultYear: number; // ₹50
  minimumArrearsDepositPerYear: number; // ₹250
  totalPenaltyPayable: number;
  totalArrearsPrincipalPayable: number;
  totalAmountRequiredToReviveAccount: number;
  accountStatusPostPayment: "REGULARIZED_ACTIVE" | "DEFAULT_IRREGULAR";
  futureSovereignYieldEarned: number;
  statutoryAdvisory: string;
}

const STATUTORY_PENALTY_PER_YEAR = 50; // ₹50 penalty
const MIN_STATUTORY_DEPOSIT_PER_YEAR = 250; // ₹250 minimum

export function evaluateSsyDefaultRevival(input: SsyDefaultRevivalInput): SsyDefaultRevivalResult {
  const {
    currentAccountBalance,
    yearsOfDefaultCount,
    yearsCompletedSinceAccountOpening,
    proposedCurrentYearDepositAmount,
    applicableInterestRatePercent = 8.2,
  } = input;

  // Rule 4(3): Account in default may be regularised before the completion of 15 years from date of opening
  const isWithin15Years = yearsCompletedSinceAccountOpening < 15;

  const penaltyTotal = yearsOfDefaultCount * STATUTORY_PENALTY_PER_YEAR;
  const arrearsPrincipal = yearsOfDefaultCount * MIN_STATUTORY_DEPOSIT_PER_YEAR;
  const totalRevivalCost = penaltyTotal + arrearsPrincipal + Math.max(0, proposedCurrentYearDepositAmount);

  if (!isWithin15Years) {
    return {
      isRevivalPermitted: false,
      statutoryFifteenYearWindowSatisfied: false,
      yearsInDefault: yearsOfDefaultCount,
      statutoryPenaltyPerDefaultYear: STATUTORY_PENALTY_PER_YEAR,
      minimumArrearsDepositPerYear: MIN_STATUTORY_DEPOSIT_PER_YEAR,
      totalPenaltyPayable: 0,
      totalArrearsPrincipalPayable: 0,
      totalAmountRequiredToReviveAccount: 0,
      accountStatusPostPayment: "DEFAULT_IRREGULAR",
      futureSovereignYieldEarned: Math.round(
        currentAccountBalance * (applicableInterestRatePercent / 100)
      ),
      statutoryAdvisory:
        "Revival window closed: 15-year deposit tenure has completed. Account remains in default, but existing balance continues to earn sovereign 8.2% interest until 21-year final maturity under Rule 7(3).",
    };
  }

  const isFullyRevived = proposedCurrentYearDepositAmount >= MIN_STATUTORY_DEPOSIT_PER_YEAR;

  return {
    isRevivalPermitted: true,
    statutoryFifteenYearWindowSatisfied: true,
    yearsInDefault: yearsOfDefaultCount,
    statutoryPenaltyPerDefaultYear: STATUTORY_PENALTY_PER_YEAR,
    minimumArrearsDepositPerYear: MIN_STATUTORY_DEPOSIT_PER_YEAR,
    totalPenaltyPayable: penaltyTotal,
    totalArrearsPrincipalPayable: arrearsPrincipal,
    totalAmountRequiredToReviveAccount: totalRevivalCost,
    accountStatusPostPayment: isFullyRevived ? "REGULARIZED_ACTIVE" : "DEFAULT_IRREGULAR",
    futureSovereignYieldEarned: Math.round(
      (currentAccountBalance + arrearsPrincipal + proposedCurrentYearDepositAmount) *
        (applicableInterestRatePercent / 100)
    ),
    statutoryAdvisory: `SSY Default Regularisation: Account successfully revived across ${yearsOfDefaultCount} defaulted years by paying ₹${penaltyTotal.toLocaleString()} penalty (₹50/yr) + ₹${arrearsPrincipal.toLocaleString()} arrears (₹250/yr). Fully active under sovereign EEE tax-free status earning 8.2% p.a.`,
  };
}

