export interface NscReinvestmentInput {
  initialDepositInr: number; // e.g. ₹1,00,000 (No upper limit)
  interestRatePct?: number; // Currently 7.70% p.a.
  investorTaxSlabPct?: number; // e.g. 30%
}

export interface NscYearlySchedule {
  year: number;
  openingPrincipalInr: number;
  interestAccruedInr: number;
  isEligibleForSection80cReinvestment: boolean;
  closingPrincipalInr: number;
}

export interface NscReinvestmentReport {
  initialDepositInr: number;
  maturityValueAt5YearsInr: number; // ₹1,000 grows to ~₹1,449.03
  totalCumulativeInterestInr: number;
  eligible80cReinvestmentInterestYears1To4Inr: number;
  taxableMaturityInterestYear5Inr: number;
  totalTaxSavedOverTenureInr: number;
  isTdsDeductedByPostOffice: boolean; // 100% NO TDS under Section 194A
  statutorySummary: string;
  yearlySchedule: NscYearlySchedule[];
}

export const NSC_TENURE_YEARS = 5;
export const NSC_DEFAULT_INTEREST_RATE_PCT = 7.70;

/**
 * Calculates 5-Year National Savings Certificate (NSC VIII Issue) accrued interest,
 * Section 80C deemed reinvestment tax deductions (Years 1-4), and zero TDS maturity.
 */
export function calculateNscReinvestment(input: NscReinvestmentInput): NscReinvestmentReport {
  const deposit = Math.max(1000, input.initialDepositInr);
  const ratePct = input.interestRatePct ?? NSC_DEFAULT_INTEREST_RATE_PCT;
  const r = ratePct / 100;
  const slabRate = ((input.investorTaxSlabPct ?? 30) / 100) * 1.04;

  const schedule: NscYearlySchedule[] = [];
  let principal = deposit;
  let reinvestment80cTotal = 0;
  let year5Interest = 0;

  for (let year = 1; year <= NSC_TENURE_YEARS; year++) {
    const interest = Math.round(principal * r);
    const isReinvested = year < NSC_TENURE_YEARS; // Years 1 to 4 only

    if (isReinvested) {
      reinvestment80cTotal += interest;
    } else {
      year5Interest = interest;
    }

    const closing = principal + interest;
    schedule.push({
      year,
      openingPrincipalInr: Math.round(principal),
      interestAccruedInr: interest,
      isEligibleForSection80cReinvestment: isReinvested,
      closingPrincipalInr: Math.round(closing),
    });

    principal = closing;
  }

  const maturityValue = Math.round(principal);
  const totalInterest = maturityValue - deposit;

  // Tax saved on initial deposit + deemed reinvestments
  const total80cClaimed = Math.min(150000, deposit) + reinvestment80cTotal;
  const totalTaxSaved = Math.round(total80cClaimed * slabRate);

  return {
    initialDepositInr: deposit,
    maturityValueAt5YearsInr: maturityValue,
    totalCumulativeInterestInr: totalInterest,
    eligible80cReinvestmentInterestYears1To4Inr: reinvestment80cTotal,
    taxableMaturityInterestYear5Inr: year5Interest,
    totalTaxSavedOverTenureInr: totalTaxSaved,
    isTdsDeductedByPostOffice: false,
    statutorySummary: `₹${deposit.toLocaleString('en-IN')} matures into ₹${maturityValue.toLocaleString('en-IN')} at 7.7% sovereign interest. ₹${reinvestment80cTotal.toLocaleString('en-IN')} deemed reinvested in Y1-Y4 for Section 80C claim with ZERO TDS on payout!`,
    yearlySchedule: schedule,
  };
}
