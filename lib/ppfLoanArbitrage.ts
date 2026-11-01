export interface PpfLoanInput {
  ppfBalanceEndPreceding2ndYearInr: number; // e.g. ₹6,00,000 (at end of 2nd preceding FY)
  targetLoanAmountInr: number; // Requested loan
  prevailingPpfInterestRatePct?: number; // 7.10%
  commercialPersonalLoanRatePct?: number; // e.g. 13.5%
  repaymentTenureMonths?: number; // Max 36 months for 1% rate
}

export interface PpfLoanReport {
  eligiblePpfBalanceInr: number;
  maximumPermissibleLoan25PctInr: number; // 25% cap
  sanctionedLoanAmountInr: number;
  ppfLoanInterestRatePct: number; // PPF rate + 1.0% (8.10%)
  alternativePersonalLoanRatePct: number;
  interestSpreadSavingsPct: number; // Difference in APR
  totalPpfLoanInterestCostInr: number;
  totalPersonalLoanInterestCostInr: number;
  netInterestArbitrageSavedInr: number;
  isWithin36MonthRepaymentLimit: boolean;
  strategicAdvisory: string;
}

export const PPF_MAX_LOAN_PCT = 25;
export const PPF_LOAN_MARKUP_RATE_PCT = 1.0;
export const PPF_PENAL_MARKUP_RATE_PCT = 6.0;

/**
 * Models PPF Loan Against Deposit facility (Year 3 to 6),
 * calculating 25% statutory borrowing ceiling and 1% ultra-low interest arbitrage vs personal loans.
 */
export function calculatePpfLoanArbitrage(input: PpfLoanInput): PpfLoanReport {
  const baseBal = Math.max(0, input.ppfBalanceEndPreceding2ndYearInr);
  const maxEligible = Math.round(baseBal * (PPF_MAX_LOAN_PCT / 100));
  const requested = Math.max(1000, input.targetLoanAmountInr);
  const sanctioned = Math.min(maxEligible, requested);

  const ppfBaseRate = input.prevailingPpfInterestRatePct ?? 7.10;
  const tenureMonths = Math.min(36, Math.max(1, input.repaymentTenureMonths ?? 36));
  const isWithin36 = tenureMonths <= 36;
  const ppfLoanRate = ppfBaseRate + (isWithin36 ? PPF_LOAN_MARKUP_RATE_PCT : PPF_PENAL_MARKUP_RATE_PCT);
  const personalRate = input.commercialPersonalLoanRatePct ?? 13.50;

  // Simple interest for PPF loan on reducing/annual basis
  const ppfInterest = Math.round(sanctioned * (ppfLoanRate / 100) * (tenureMonths / 12));
  const personalInterest = Math.round(sanctioned * (personalRate / 100) * (tenureMonths / 12));
  const arbitrageSaved = Math.max(0, personalInterest - ppfInterest);
  const spreadPct = Number((personalRate - ppfLoanRate).toFixed(2));

  return {
    eligiblePpfBalanceInr: baseBal,
    maximumPermissibleLoan25PctInr: maxEligible,
    sanctionedLoanAmountInr: sanctioned,
    ppfLoanInterestRatePct: ppfLoanRate,
    alternativePersonalLoanRatePct: personalRate,
    interestSpreadSavingsPct: spreadPct,
    totalPpfLoanInterestCostInr: ppfInterest,
    totalPersonalLoanInterestCostInr: personalInterest,
    netInterestArbitrageSavedInr: arbitrageSaved,
    isWithin36MonthRepaymentLimit: isWithin36,
    strategicAdvisory: `Borrowing ₹${sanctioned.toLocaleString('en-IN')} against PPF at ${ppfLoanRate}% p.a. saves ₹${arbitrageSaved.toLocaleString('en-IN')} vs a ${personalRate}% personal loan, while your PPF corpus continues earning 7.1% tax-free!`,
  };
}
