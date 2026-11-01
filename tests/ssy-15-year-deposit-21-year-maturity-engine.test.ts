import { calculateSsy15Vs21Maturity } from '../lib/ssy15YearDeposit21YearMaturityEngine';

describe('Feature 283: SSY 15-Yr Deposit vs 21-Yr Maturity Compounding Rules', () => {
  it('correctly models 15 years of deposits and 6 years of pure compounding growth to Year 21', () => {
    const res = calculateSsy15Vs21Maturity({
      annualDepositAmount: 150000,
      interestRatePercent: 8.2,
    });

    expect(res.statutoryDepositPeriodYears).toBe(15);
    expect(res.statutoryMaturityPeriodYears).toBe(21);
    expect(res.totalPrincipalDepositedOver15Years).toBe(2250000); // 15 * 1.5L
    expect(res.corpusAtEndOfYear15).toBeGreaterThan(4400000);
    expect(res.corpusAtMaturityYear21).toBeGreaterThan(7000000);
    expect(res.growthOnlyPhaseInterestGain).toBeGreaterThan(2500000);
    expect(res.yearlyProjections.length).toBe(21);
    expect(res.yearlyProjections[15].depositMadeInYear).toBe(0); // Year 16 zero deposit
  });
});
