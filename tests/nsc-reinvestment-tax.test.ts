import { calculateNscReinvestment } from '../lib/nscReinvestmentTax';

describe('NSC VIII Issue Deemed Reinvestment & Tax Engine', () => {
  it('calculates 5-year compounding with Years 1-4 deemed reinvested for Section 80C', () => {
    const report = calculateNscReinvestment({
      initialDepositInr: 100000,
      interestRatePct: 7.7,
      investorTaxSlabPct: 30,
    });

    expect(report.maturityValueAt5YearsInr).toBe(144903);
    expect(report.totalCumulativeInterestInr).toBe(44903);
    expect(report.eligible80cReinvestmentInterestYears1To4Inr).toBeGreaterThan(30000);
    expect(report.taxableMaturityInterestYear5Inr).toBeGreaterThan(9000);
    expect(report.isTdsDeductedByPostOffice).toBe(false);
    expect(report.yearlySchedule.length).toBe(5);
    expect(report.yearlySchedule[4].isEligibleForSection80cReinvestment).toBe(false); // Year 5 not reinvested
  });
});
