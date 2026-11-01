export interface LoanParameters {
  principal: number; // e.g. 40,00,000 (40L Home Loan)
  annualInterestRatePct: number; // e.g. 8.5%
  tenureYears: number; // e.g. 20 years
  monthlyPrepayment: number; // extra principal prepayment each month
  annualExtraEmiCount: number; // 1 extra EMI every year
}

export interface AmortizationSummary {
  standardEmi: number;
  totalStandardPayment: number;
  totalStandardInterest: number;
  acceleratedTotalPayment: number;
  acceleratedTotalInterest: number;
  totalInterestSaved: number;
  tenureSavedMonths: number;
  tenureSavedYears: number;
  newTenureMonths: number;
  interestSavedPct: number;
}

/**
 * Calculates standard EMI and the impact of monthly/annual prepayments.
 */
export function calculateLoanPrepayment(params: LoanParameters): AmortizationSummary {
  const p = Math.max(1000, params.principal);
  const r = (params.annualInterestRatePct / 100) / 12;
  const n = Math.max(1, params.tenureYears * 12);

  // Standard EMI formula: P * r * (1 + r)^n / ((1 + r)^n - 1)
  const standardEmi = Math.round((p * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1));
  const totalStandardPayment = standardEmi * n;
  const totalStandardInterest = Math.max(0, totalStandardPayment - p);

  // Accelerated amortization simulation
  let balance = p;
  let monthsElapsed = 0;
  let acceleratedTotalInterest = 0;
  let acceleratedTotalPayment = 0;

  const extraMonthly = Math.max(0, params.monthlyPrepayment);
  const extraAnnual = Math.max(0, params.annualExtraEmiCount * standardEmi);

  while (balance > 10 && monthsElapsed < n) {
    monthsElapsed++;
    const interestForMonth = balance * r;
    acceleratedTotalInterest += interestForMonth;

    let principalPaidThisMonth = standardEmi - interestForMonth;
    let extraPaymentThisMonth = extraMonthly;

    // Add extra annual EMI once every 12 months
    if (monthsElapsed % 12 === 0 && extraAnnual > 0) {
      extraPaymentThisMonth += extraAnnual;
    }

    const totalPaidThisMonth = Math.min(balance + interestForMonth, standardEmi + extraPaymentThisMonth);
    acceleratedTotalPayment += totalPaidThisMonth;

    balance = Math.max(0, balance + interestForMonth - totalPaidThisMonth);
  }

  const tenureSavedMonths = Math.max(0, n - monthsElapsed);
  const tenureSavedYears = Number((tenureSavedMonths / 12).toFixed(1));
  const totalInterestSaved = Math.max(0, Math.round(totalStandardInterest - acceleratedTotalInterest));
  const interestSavedPct =
    totalStandardInterest > 0
      ? Number(((totalInterestSaved / totalStandardInterest) * 100).toFixed(1))
      : 0;

  return {
    standardEmi,
    totalStandardPayment,
    totalStandardInterest,
    acceleratedTotalPayment: Math.round(acceleratedTotalPayment),
    acceleratedTotalInterest: Math.round(acceleratedTotalInterest),
    totalInterestSaved,
    tenureSavedMonths,
    tenureSavedYears,
    newTenureMonths: monthsElapsed,
    interestSavedPct,
  };
}

