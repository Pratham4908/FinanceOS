import { calculateMsscInvestment, MSSC_MAX_DEPOSIT_INR } from '../lib/msscCalculator';

describe('calculateMsscInvestment (Feature 119)', () => {
  it('computes 2-year maturity correctly for maximum deposit ₹2,00,000 at 7.5%', () => {
    const report = calculateMsscInvestment({
      depositAmountInr: 200000,
      annualInterestRatePct: 7.5,
      taxSlabRatePct: 20,
    });

    expect(report.principalInr).toBe(200000);
    expect(report.tenureYears).toBe(2);
    // 200,000 * (1 + 0.075/4)^8 ~= 232,044
    expect(report.maturityAmountInr).toBe(232044);
    expect(report.totalInterestEarnedInr).toBe(32044);
    expect(report.partialWithdrawalAllowedInr).toBeGreaterThan(80000);
    expect(report.netPostTaxGainInr).toBeLessThan(report.totalInterestEarnedInr);
  });

  it('clamps deposit to maximum ₹2,00,000 cap', () => {
    const report = calculateMsscInvestment({
      depositAmountInr: 500000,
    });
    expect(report.principalInr).toBe(MSSC_MAX_DEPOSIT_INR);
  });
});

