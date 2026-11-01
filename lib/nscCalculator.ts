export interface NscParameters {
  depositAmount: number; // minimum ₹1,000, no upper limit
  annualRatePct?: number; // currently 7.7% p.a.
}

export interface NscYearBreakdown {
  yearNumber: number;
  openingPrincipal: number;
  interestAccruedThisYear: number;
  closingBalance: number;
  isEligibleFor80cReinvestment: boolean; // true for years 1 to 4
}

export interface NscReport {
  depositAmount: number;
  tenureYears: number; // 5 years
  annualRatePct: number;
  maturityCorpusInr: number;
  totalInterestEarnedInr: number;
  wealthMultiplierRatio: number;
  yearSchedule: NscYearBreakdown[];
  totalDeemed80cReinvestmentInr: number; // sum of years 1 to 4 interest
  year5TaxableInterestInr: number;
}

export const CURRENT_NSC_RATE_PCT = 7.7;
export const MIN_NSC_DEPOSIT = 1000;

/**
 * Calculates National Savings Certificate (NSC VIII Issue) 5-Year Compounding Matrix.
 */
export function calculateNsc(params: NscParameters): NscReport {
  const deposit = Math.max(MIN_NSC_DEPOSIT, params.depositAmount);
  const rate = (params.annualRatePct || CURRENT_NSC_RATE_PCT) / 100;
  const tenure = 5;

  let balance = deposit;
  const schedule: NscYearBreakdown[] = [];
  let deemedReinvested80c = 0;
  let year5Interest = 0;

  for (let yr = 1; yr <= tenure; yr++) {
    const opening = balance;
    const interest = Math.round(opening * rate);
    balance = opening + interest;

    const isReinvested = yr < tenure;
    if (isReinvested) {
      deemedReinvested80c += interest;
    } else {
      year5Interest = interest;
    }

    schedule.push({
      yearNumber: yr,
      openingPrincipal: opening,
      interestAccruedThisYear: interest,
      closingBalance: balance,
      isEligibleFor80cReinvestment: isReinvested,
    });
  }

  const totalInterest = balance - deposit;

  return {
    depositAmount: deposit,
    tenureYears: tenure,
    annualRatePct: params.annualRatePct || CURRENT_NSC_RATE_PCT,
    maturityCorpusInr: balance,
    totalInterestEarnedInr: totalInterest,
    wealthMultiplierRatio: Number((balance / deposit).toFixed(2)),
    yearSchedule: schedule,
    totalDeemed80cReinvestmentInr: deemedReinvested80c,
    year5TaxableInterestInr: year5Interest,
  };
}

