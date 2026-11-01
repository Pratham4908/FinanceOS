import { calculateSsyMilestone, SSY_MAX_ANNUAL_DEPOSIT_INR } from '../lib/ssyMilestoneEngine';

describe('SSY Milestone & 21-Year Compounding Engine', () => {
  it('calculates 15-year deposit and 21-year maturity with 50% withdrawal at 18', () => {
    const report = calculateSsyMilestone({
      annualDepositInr: 150000,
      girlChildCurrentAgeYears: 0,
      interestRatePct: 8.2,
      taxSlabRatePct: 30,
    });

    expect(report.totalDeposit15YearsInr).toBe(150000 * 15);
    expect(report.maturityCorpusAt21YearsInr).toBeGreaterThan(6000000); // Expect > ₹60 Lakhs
    expect(report.totalInterestAccumulatedInr).toBeGreaterThan(report.totalDeposit15YearsInr);
    expect(report.partialWithdrawalEligibleAt18Inr).toBeGreaterThan(2000000);
    expect(report.taxStatus).toBe('EEE_100_PERCENT_EXEMPT');
  });

  it('enforces statutory ₹1,50,000 maximum deposit cap', () => {
    const report = calculateSsyMilestone({
      annualDepositInr: 300000,
      girlChildCurrentAgeYears: 2,
    });

    expect(report.annualDepositInr).toBe(SSY_MAX_ANNUAL_DEPOSIT_INR);
  });
});
