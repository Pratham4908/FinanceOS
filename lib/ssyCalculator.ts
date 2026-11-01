export interface SsyParameters {
  girlChildAge: number; // 0 to 10 years
  annualDeposit: number; // ₹250 to ₹1,50,000
  annualInterestRatePct?: number; // currently 8.2% p.a.
}

export interface SsyProjectionPoint {
  yearNumber: number;
  girlAge: number;
  depositThisYear: number;
  interestEarnedThisYear: number;
  closingBalance: number;
}

export interface SsyReport {
  maturityAge: number; // age 21
  maturityYear: number;
  totalDepositYears: number; // 15 years of deposit
  totalPrincipalInvested: number;
  maturityCorpus: number;
  totalTaxFreeInterestEarned: number;
  educationWithdrawalAvailableAt18: number; // 50% of balance at age 18
  interestMultiplierRatio: number; // e.g. 2.1x
  timeline: SsyProjectionPoint[];
}

export const CURRENT_SSY_RATE_PCT = 8.2; // Sovereign Govt Rate for SSY
export const MAX_SSY_ANNUAL_DEPOSIT = 150000;

/**
 * Calculates Sukanya Samriddhi Yojana (SSY) 21-year compounding with 8.2% sovereign rate.
 * Deposit period: 15 years.
 * Maturity: 21 years from account opening.
 */
export function calculateSsyProjection(params: SsyParameters): SsyReport {
  const childAge = Math.min(10, Math.max(0, params.girlChildAge));
  const annualDeposit = Math.min(MAX_SSY_ANNUAL_DEPOSIT, Math.max(250, params.annualDeposit));
  const rate = (params.annualInterestRatePct || CURRENT_SSY_RATE_PCT) / 100;

  let balance = 0;
  let totalInvested = 0;
  let totalInterest = 0;
  let educationWithdrawalAt18 = 0;
  const timeline: SsyProjectionPoint[] = [];
  const currentYear = new Date().getFullYear();

  for (let year = 1; year <= 21; year++) {
    const girlAge = childAge + year;
    // Deposits are made only for the first 15 years
    const depositThisYear = year <= 15 ? annualDeposit : 0;
    totalInvested += depositThisYear;

    // Interest compounded annually on balance + deposit
    const interestThisYear = Math.round((balance + depositThisYear) * rate);
    totalInterest += interestThisYear;
    balance += depositThisYear + interestThisYear;

    if (girlAge === 18 && educationWithdrawalAt18 === 0) {
      educationWithdrawalAt18 = Math.round(balance * 0.50);
    }

    timeline.push({
      yearNumber: year,
      girlAge,
      depositThisYear,
      interestEarnedThisYear: interestThisYear,
      closingBalance: Math.round(balance),
    });
  }

  const maturityYear = currentYear + 21;
  const interestMultiplierRatio =
    totalInvested > 0 ? Number((totalInterest / totalInvested).toFixed(1)) : 0;

  return {
    maturityAge: childAge + 21,
    maturityYear,
    totalDepositYears: 15,
    totalPrincipalInvested: totalInvested,
    maturityCorpus: Math.round(balance),
    totalTaxFreeInterestEarned: totalInterest,
    educationWithdrawalAvailableAt18: educationWithdrawalAt18 || Math.round(balance * 0.4),
    interestMultiplierRatio,
    timeline,
  };
}

