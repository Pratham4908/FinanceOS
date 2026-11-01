import { comparePotdVsTaxSaverFd } from '../lib/potdVsTaxSaverFd';

describe('comparePotdVsTaxSaverFd (Feature 118)', () => {
  it('correctly calculates 5-year POTD vs Bank Tax Saver FD for ₹1,50,000 max 80C deposit', () => {
    const report = comparePotdVsTaxSaverFd({
      depositAmountInr: 150000,
      potdRatePct: 7.5,
      bankTaxSaverFdRatePct: 7.0,
      taxSlabRatePct: 30,
    });

    expect(report.depositAmountInr).toBe(150000);
    expect(report.section80cDeductionInr).toBe(150000);
    // At 7.5% quarterly compounding over 5 years:
    // Effective rate = (1 + 0.075/4)^4 - 1 = (1.01875)^4 - 1 ~= 0.077136
    // 150000 * (1 + 0.077136)^5 ~= 217491
    expect(report.potdTotalMaturityInr).toBeGreaterThan(210000);
    expect(report.potdTotalMaturityInr).toBeGreaterThan(report.bankFdTotalMaturityInr);
    expect(report.postOfficeSovereignLeadInr).toBeGreaterThan(5000);
    expect(report.immediateTaxSavedInr).toBe(Math.round(150000 * 0.312));
    expect(report.sovereignSafetyRating).toContain('100% Sovereign Guarantee');
  });

  it('caps deposit to ₹1.5L for 80C deduction limit', () => {
    const report = comparePotdVsTaxSaverFd({
      depositAmountInr: 250000,
    });
    expect(report.depositAmountInr).toBe(150000);
    expect(report.section80cDeductionInr).toBe(150000);
  });
});

