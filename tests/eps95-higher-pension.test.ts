import { calculateEps95HigherPension, EPS_STATUTORY_WAGE_CEILING_INR } from '../lib/eps95HigherPension';

describe('EPS-95 Higher Pension Supreme Court Verdict Engine', () => {
  it('calculates pension surge on actual wages with 2 bonus service years for 20+ years service', () => {
    const report = calculateEps95HigherPension({
      actualAverageMonthlySalary60MonthsInr: 85000,
      pensionableServiceYears: 30,
    });

    expect(report.bonusServiceYearsAdded).toBe(2);
    expect(report.effectivePensionableService).toBe(32);
    // Capped = (32 * 15,000) / 70 = 6,857
    expect(report.monthlyPensionOnStatutoryCeilingInr).toBe(6857);
    // Actual = (32 * 85,000) / 70 = 38,857
    expect(report.monthlyPensionOnActualSalaryInr).toBe(38857);
    expect(report.monthlyPensionIncrementInr).toBe(38857 - 6857);
    expect(report.estimatedEpfToEpsTransferDemandInr).toBeGreaterThan(500000);
  });
});
