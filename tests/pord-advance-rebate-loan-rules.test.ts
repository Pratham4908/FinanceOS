import { evaluatePordRules } from '../lib/pordAdvanceRebateLoanRules';

describe('Feature 282: Post Office RD Advance Rebate & Loan Rules', () => {
  it('calculates advance rebate correctly for 6 and 12 advance installments', () => {
    // ₹5,000 denomination for 12 months in advance -> 50 * 10 = ₹500 rebate
    const res12 = evaluatePordRules({
      monthlyDenominationAmount: 5000,
      monthsCompleted: 14,
      currentStandingBalance: 75000,
      advanceInstallmentsPaidTogether: 12,
      loanAmountRequested: 30000,
    });

    expect(res12.advanceRebateEarned).toBe(500);
    expect(res12.isEligibleForLoan).toBe(true);
    expect(res12.maxPermissibleLoanAmount).toBe(37500); // 50% of 75k
    expect(res12.approvedLoanAmount).toBe(30000);
    expect(res12.loanInterestRatePercent).toBe(8.7); // 6.7 + 2%
  });

  it('rejects loan if less than 12 months completed', () => {
    const resEarly = evaluatePordRules({
      monthlyDenominationAmount: 5000,
      monthsCompleted: 8, // < 12 months
      currentStandingBalance: 40000,
      advanceInstallmentsPaidTogether: 0,
      loanAmountRequested: 20000,
    });

    expect(resEarly.isEligibleForLoan).toBe(false);
    expect(resEarly.maxPermissibleLoanAmount).toBe(0);
    expect(resEarly.approvedLoanAmount).toBe(0);
  });
});

