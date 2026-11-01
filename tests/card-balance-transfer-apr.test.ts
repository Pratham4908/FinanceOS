import { calculateBalanceTransferApr } from '../lib/cardBalanceTransferApr';

describe('calculateBalanceTransferApr (Feature 135)', () => {
  it('correctly calculates true effective APR including 2% fee + 18% GST', () => {
    const report = calculateBalanceTransferApr({
      transferredBalanceInr: 100000,
      tenorMonths: 6,
      monthlyInterestRatePct: 1.10, // 13.2% nominal
      upfrontProcessingFeePct: 2.0,
      plannedMonthlyFreshSpendInr: 15000,
    });

    expect(report.transferredBalanceInr).toBe(100000);
    // 2% of 100,000 = 2,000 + 18% GST = 2,360
    expect(report.upfrontFeeWithGstInr).toBe(2360);
    expect(report.monthlyEmiInr).toBeGreaterThan(17000);
    expect(report.totalCostOfTransferInr).toBe(report.totalInterestPaidInr + 2360);
    expect(report.effectiveAnnualPercentageRateAprPct).toBeGreaterThan(17);
    expect(report.gracePeriodForfeitureRisk).toBe(true);
    expect(report.criticalAdvisory).toContain('CRITICAL WARNING: Balance transfer revokes interest-free grace period');
  });

  it('classifies high APR as EXPENSIVE_TRAP when combined APR exceeds 22%', () => {
    const report = calculateBalanceTransferApr({
      transferredBalanceInr: 50000,
      tenorMonths: 3,
      monthlyInterestRatePct: 1.5, // 18% nominal
      upfrontProcessingFeePct: 2.5,
    });

    expect(report.verdict).toBe('EXPENSIVE_TRAP');
    expect(report.effectiveAnnualPercentageRateAprPct).toBeGreaterThan(22);
  });
});

