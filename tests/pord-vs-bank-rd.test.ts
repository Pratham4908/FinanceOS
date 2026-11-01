import { comparePordVsBankRd } from '../lib/pordVsBankRd';

describe('comparePordVsBankRd (Feature 143)', () => {
  it('correctly calculates 5-year PORD vs Bank RD for ₹10,000/month deposit', () => {
    const report = comparePordVsBankRd({
      monthlyDepositInr: 10000,
      pordRatePct: 6.70,
      bankRdRatePct: 6.50,
      investorTaxSlabPct: 30,
    });

    expect(report.monthlyDepositInr).toBe(10000);
    expect(report.tenureYears).toBe(5);
    expect(report.totalDepositedInr).toBe(600000); // 10k * 60
    expect(report.pordMaturityInr).toBeGreaterThan(710000);
    expect(report.pordTotalInterestInr).toBeGreaterThan(110000);
    expect(report.pordLoanAvailableAfter1YrInr).toBeGreaterThan(60000); // 50% of 1st year balance
    expect(report.pordMaturityInr).toBeGreaterThan(report.bankRdMaturityInr);
    expect(report.postOfficeSovereignSpreadInr).toBeGreaterThan(0);
    expect(report.bankRdTdsDeductedInr).toBeGreaterThan(0);
    expect(report.sovereignAdvisory).toContain('50% liquidity loan');
  });
});

