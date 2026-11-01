import { calculatePpfPartialWithdrawal7thYear } from '../lib/ppfPartialWithdrawal7thYear';

describe('PPF 7th Year Partial Withdrawal Liquidity Engine', () => {
  it('calculates 50% of the lesser of T-4 and T-1 balance in 7th year', () => {
    const report = calculatePpfPartialWithdrawal7thYear({
      currentFinancialYearNumber: 7,
      balanceEndOfPrecedingYearInr: 950000, // T-1 = 9.5 Lakhs
      balanceEndOf4thPrecedingYearInr: 400000, // T-4 = 4.0 Lakhs (Lesser)
      outstandingLoanBalanceInr: 0,
    });

    expect(report.isEligibleForPartialWithdrawal).toBe(true);
    expect(report.benchmarkLesserBalanceInr).toBe(400000);
    expect(report.maximumPermissibleWithdrawalInr).toBe(200000); // 50% of 4 Lakhs
    expect(report.netWithdrawalPayableAfterLoanInr).toBe(200000);
  });

  it('deducts outstanding loan balance from permissible withdrawal', () => {
    const report = calculatePpfPartialWithdrawal7thYear({
      currentFinancialYearNumber: 8,
      balanceEndOfPrecedingYearInr: 1200000,
      balanceEndOf4thPrecedingYearInr: 600000,
      outstandingLoanBalanceInr: 50000,
    });

    expect(report.maximumPermissibleWithdrawalInr).toBe(300000); // 50% of 6L
    expect(report.netWithdrawalPayableAfterLoanInr).toBe(250000); // 300k - 50k
  });

  it('rejects partial withdrawal before Year 7', () => {
    const report = calculatePpfPartialWithdrawal7thYear({
      currentFinancialYearNumber: 5,
      balanceEndOfPrecedingYearInr: 600000,
      balanceEndOf4thPrecedingYearInr: 200000,
    });

    expect(report.isEligibleForPartialWithdrawal).toBe(false);
    expect(report.maximumPermissibleWithdrawalInr).toBe(0);
  });
});
