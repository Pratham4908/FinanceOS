export interface PomisParameters {
  depositAmount: number; // ₹1,000 to ₹15,00,000 (Joint) or ₹9,00,000 (Single)
  accountType?: "single" | "joint";
  annualInterestRatePct?: number; // currently 7.4% p.a.
}

export interface PomisReport {
  accountType: "single" | "joint";
  depositAmount: number;
  maxDepositLimit: number; // ₹9L for single, ₹15L for joint
  annualInterestRatePct: number;
  tenureYears: number; // 5 years
  monthlyPayoutInr: number;
  annualPayoutInr: number;
  fiveYearTotalInterestPayoutInr: number;
  maturityPrincipalReturnedInr: number;
  totalMaturityRealizedInr: number;
  prematureWithdrawalRules: {
    year1To3PenaltyPct: number; // 2% deduction of deposit
    year3To5PenaltyPct: number; // 1% deduction of deposit
    penaltyAmountYear1To3: number;
    penaltyAmountYear3To5: number;
  };
}

export const CURRENT_POMIS_RATE_PCT = 7.4;
export const MAX_POMIS_SINGLE_LIMIT = 900000; // ₹9 Lakhs
export const MAX_POMIS_JOINT_LIMIT = 1500000; // ₹15 Lakhs
export const MIN_POMIS_DEPOSIT = 1000;

/**
 * Calculates Post Office Monthly Income Scheme (POMIS) Cash Flow & Premature Exit Penalties.
 */
export function calculatePomis(params: PomisParameters): PomisReport {
  const isJoint = params.accountType === "joint";
  const maxLimit = isJoint ? MAX_POMIS_JOINT_LIMIT : MAX_POMIS_SINGLE_LIMIT;
  const deposit = Math.min(maxLimit, Math.max(MIN_POMIS_DEPOSIT, params.depositAmount));
  const rate = (params.annualInterestRatePct || CURRENT_POMIS_RATE_PCT) / 100;
  const tenure = 5;

  const annualPayout = Math.round(deposit * rate);
  const monthlyPayout = Math.round(annualPayout / 12);
  const fiveYearTotalInterest = annualPayout * tenure;

  return {
    accountType: isJoint ? "joint" : "single",
    depositAmount: deposit,
    maxDepositLimit: maxLimit,
    annualInterestRatePct: params.annualInterestRatePct || CURRENT_POMIS_RATE_PCT,
    tenureYears: tenure,
    monthlyPayoutInr: monthlyPayout,
    annualPayoutInr: annualPayout,
    fiveYearTotalInterestPayoutInr: fiveYearTotalInterest,
    maturityPrincipalReturnedInr: deposit,
    totalMaturityRealizedInr: deposit + fiveYearTotalInterest,
    prematureWithdrawalRules: {
      year1To3PenaltyPct: 2.0,
      year3To5PenaltyPct: 1.0,
      penaltyAmountYear1To3: Math.round(deposit * 0.02),
      penaltyAmountYear3To5: Math.round(deposit * 0.01),
    },
  };
}

