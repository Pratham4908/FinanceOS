import { calculateMsscInvestment } from '../lib/msscMahilaSammanRules';

describe('Feature 320: Mahila Samman Savings Certificate (MSSC) Rules Engine', () => {
  it('computes 2-year maturity at 7.5% quarterly compounding for maximum ₹2,00,000 deposit', () => {
    const res = calculateMsscInvestment({
      depositAmount: 200000,
      existingMsscTotalDeposits: 0,
      monthsElapsedSinceLastAccount: 0,
      isWomanOrMinorGirl: true,
      monthsHeldAtExit: 24,
      exitType: 'NORMAL_MATURITY_24M',
    });

    expect(res.isValidAccount).toBe(true);
    expect(res.effectiveAnnualRate).toBe(7.5);
    // Quarterly compounding over 8 quarters: 200000 * (1 + 0.075/4)^8 ≈ 232,044
    expect(res.maturityAmount).toBeGreaterThan(232000);
    expect(res.interestEarned).toBeGreaterThan(32000);
    expect(res.maxAllowablePartialWithdrawal).toBe(Math.round(res.maturityAmount * 0.4));
    expect(res.tdsDeducted).toBe(0);
  });

  it('rejects deposit that breaches aggregate ₹2,00,000 ceiling', () => {
    const res = calculateMsscInvestment({
      depositAmount: 150000,
      existingMsscTotalDeposits: 100000,
      monthsElapsedSinceLastAccount: 4,
      isWomanOrMinorGirl: true,
      monthsHeldAtExit: 24,
      exitType: 'NORMAL_MATURITY_24M',
    });

    expect(res.isValidAccount).toBe(false);
    expect(res.rejectionReason).toContain('cannot exceed ₹2,00,000 ceiling');
  });

  it('enforces 3-month interval between multiple accounts', () => {
    const res = calculateMsscInvestment({
      depositAmount: 50000,
      existingMsscTotalDeposits: 50000,
      monthsElapsedSinceLastAccount: 2, // Only 2 months elapsed
      isWomanOrMinorGirl: true,
      monthsHeldAtExit: 24,
      exitType: 'NORMAL_MATURITY_24M',
    });

    expect(res.isValidAccount).toBe(false);
    expect(res.rejectionReason).toContain('mandatory interval of 3 months');
  });

  it('penalizes voluntary premature exit after 6 months with 2% interest reduction (5.5% p.a.)', () => {
    const res = calculateMsscInvestment({
      depositAmount: 100000,
      existingMsscTotalDeposits: 0,
      monthsElapsedSinceLastAccount: 0,
      isWomanOrMinorGirl: true,
      monthsHeldAtExit: 12,
      exitType: 'VOLUNTARY_PREMATURE_AFTER_6M',
    });

    expect(res.isValidAccount).toBe(true);
    expect(res.effectiveAnnualRate).toBe(5.5);
  });

  it('prohibits voluntary exit before 6 months lock-in', () => {
    const res = calculateMsscInvestment({
      depositAmount: 50000,
      existingMsscTotalDeposits: 0,
      monthsElapsedSinceLastAccount: 0,
      isWomanOrMinorGirl: true,
      monthsHeldAtExit: 4,
      exitType: 'VOLUNTARY_PREMATURE_AFTER_6M',
    });

    expect(res.isValidAccount).toBe(false);
    expect(res.rejectionReason).toContain('strictly prohibited before completion of 6 months');
  });

  it('disallows male applicants without minor girl guardianship', () => {
    const res = calculateMsscInvestment({
      depositAmount: 50000,
      existingMsscTotalDeposits: 0,
      monthsElapsedSinceLastAccount: 0,
      isWomanOrMinorGirl: false,
      monthsHeldAtExit: 24,
      exitType: 'NORMAL_MATURITY_24M',
    });

    expect(res.isValidAccount).toBe(false);
    expect(res.rejectionReason).toContain('exclusively restricted to female citizens');
  });
});
