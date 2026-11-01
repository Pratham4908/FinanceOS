export interface KvpParameters {
  depositAmount: number; // minimum ₹1,000
  annualRatePct?: number; // currently 7.5% p.a.
}

export interface KvpReport {
  depositAmount: number;
  annualRatePct: number;
  doublingMonths: number; // 115 months
  doublingYearsAndMonths: string; // "9 Years & 7 Months"
  maturityAmountInr: number; // exactly 2x deposit
  totalInterestEarnedInr: number;
  lockInMonths: number; // 30 months (2.5 years)
  canBePledgedForBankLoans: boolean;
  prematureWithdrawalSchedule: {
    tenureElapsed: string;
    valuePerThousandInr: number;
  }[];
}

export const CURRENT_KVP_RATE_PCT = 7.5;
export const KVP_DOUBLING_MONTHS = 115;
export const MIN_KVP_DEPOSIT = 1000;

/**
 * Calculates Kisan Vikas Patra (KVP) Doubling Timeline & Premature Encashment Milestones.
 */
export function calculateKvp(params: KvpParameters): KvpReport {
  const deposit = Math.max(MIN_KVP_DEPOSIT, params.depositAmount);
  const maturityAmount = deposit * 2;
  const interest = maturityAmount - deposit;

  return {
    depositAmount: deposit,
    annualRatePct: params.annualRatePct || CURRENT_KVP_RATE_PCT,
    doublingMonths: KVP_DOUBLING_MONTHS,
    doublingYearsAndMonths: "9 Years & 7 Months",
    maturityAmountInr: maturityAmount,
    totalInterestEarnedInr: interest,
    lockInMonths: 30, // 2.5 years
    canBePledgedForBankLoans: true,
    prematureWithdrawalSchedule: [
      { tenureElapsed: "2.5 Years (Lock-in End)", valuePerThousandInr: 1154 },
      { tenureElapsed: "4 Years", valuePerThousandInr: 1284 },
      { tenureElapsed: "6 Years", valuePerThousandInr: 1488 },
      { tenureElapsed: "8 Years", valuePerThousandInr: 1738 },
      { tenureElapsed: "9.58 Years (Maturity)", valuePerThousandInr: 2000 },
    ],
  };
}

