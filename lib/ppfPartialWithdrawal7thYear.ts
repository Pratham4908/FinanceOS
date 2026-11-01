export interface PpfPartialWithdrawalInput {
  currentFinancialYearNumber: number; // Must be >= 7
  balanceEndOfPrecedingYearInr: number; // Balance at end of Year (T-1)
  balanceEndOf4thPrecedingYearInr: number; // Balance at end of Year (T-4)
  outstandingLoanBalanceInr?: number; // Deducted if unpaid
}

export interface PpfPartialWithdrawalReport {
  isEligibleForPartialWithdrawal: boolean;
  statutoryRuleSummary: string;
  balanceEndOfPrecedingYearInr: number;
  balanceEndOf4thPrecedingYearInr: number;
  benchmarkLesserBalanceInr: number;
  maximumPermissibleWithdrawalInr: number; // 50% of lesser balance
  netWithdrawalPayableAfterLoanInr: number;
  taxStatus: '100_PERCENT_TAX_FREE_EEE';
  statutoryAdvisory: string;
}

/**
 * Calculates Public Provident Fund (PPF) 7th year partial withdrawal limit
 * (50% of lesser of Year T-4 balance and Year T-1 balance) under PPF Scheme 2019.
 */
export function calculatePpfPartialWithdrawal7thYear(input: PpfPartialWithdrawalInput): PpfPartialWithdrawalReport {
  const year = input.currentFinancialYearNumber;
  const isEligible = year >= 7;

  const t1 = Math.max(0, input.balanceEndOfPrecedingYearInr);
  const t4 = Math.max(0, input.balanceEndOf4thPrecedingYearInr);
  const loan = Math.max(0, input.outstandingLoanBalanceInr ?? 0);

  if (!isEligible) {
    return {
      isEligibleForPartialWithdrawal: false,
      statutoryRuleSummary: `Current year is Year ${year}. Partial withdrawals are permitted only from the 7th financial year onwards.`,
      balanceEndOfPrecedingYearInr: t1,
      balanceEndOf4thPrecedingYearInr: t4,
      benchmarkLesserBalanceInr: 0,
      maximumPermissibleWithdrawalInr: 0,
      netWithdrawalPayableAfterLoanInr: 0,
      taxStatus: '100_PERCENT_TAX_FREE_EEE',
      statutoryAdvisory: `PPF account has not completed the 5-year lock-in period. You may explore the PPF Loan facility (available from Year 3 to 6).`,
    };
  }

  const lesserBenchmark = Math.min(t1, t4);
  const maxWithdrawal = Math.round(lesserBenchmark * 0.50);
  const netPayable = Math.max(0, maxWithdrawal - loan);

  return {
    isEligibleForPartialWithdrawal: true,
    statutoryRuleSummary: `Eligible: 50% of lower of Year T-4 (₹${t4.toLocaleString('en-IN')}) and Year T-1 (₹${t1.toLocaleString('en-IN')}) balance.`,
    balanceEndOfPrecedingYearInr: t1,
    balanceEndOf4thPrecedingYearInr: t4,
    benchmarkLesserBalanceInr: lesserBenchmark,
    maximumPermissibleWithdrawalInr: maxWithdrawal,
    netWithdrawalPayableAfterLoanInr: netPayable,
    taxStatus: '100_PERCENT_TAX_FREE_EEE',
    statutoryAdvisory: `100% TAX-FREE WITHDRAWAL: You can withdraw up to ₹${netPayable.toLocaleString('en-IN')} in Year ${year}. This does not affect continuation of your PPF account or 7.1% compounding!`,
  };
}
