import { calculatePpfLoanArbitrage, PPF_MAX_LOAN_PCT } from '../lib/ppfLoanArbitrage';

describe('PPF Loan Against Deposit Arbitrage Engine', () => {
  it('enforces 25% borrowing limit and calculates 1% interest markup arbitrage', () => {
    const report = calculatePpfLoanArbitrage({
      ppfBalanceEndPreceding2ndYearInr: 600000,
      targetLoanAmountInr: 200000, // Requested 2L, capped at 25% of 6L = 1.5L
      prevailingPpfInterestRatePct: 7.1,
      commercialPersonalLoanRatePct: 13.5,
      repaymentTenureMonths: 24,
    });

    expect(report.maximumPermissibleLoan25PctInr).toBe(150000);
    expect(report.sanctionedLoanAmountInr).toBe(150000);
    expect(report.ppfLoanInterestRatePct).toBe(8.1); // 7.1 + 1.0
    expect(report.interestSpreadSavingsPct).toBe(5.4); // 13.5 - 8.1
    expect(report.netInterestArbitrageSavedInr).toBeGreaterThan(15000);
  });
});
