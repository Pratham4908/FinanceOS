import { calculateHealthOpdCostBenefit } from '../lib/healthOpdCoverEngine';

describe('Health Insurance OPD & Dental Rider Cost-Benefit Engine', () => {
  it('determines economic viability when outpatient spending exceeds net rider premium', () => {
    const report = calculateHealthOpdCostBenefit({
      annualOpdRiderPremiumInr: 7500,
      annualCoverageLimitInr: 15000,
      estimatedAnnualOutpatientSpendInr: 12000,
      averageDoctorConsultationFeeInr: 1000,
      taxSlabRatePct: 30,
    });

    expect(report.section80dTaxSavedOnPremiumInr).toBe(2340);
    expect(report.netEffectiveRiderCostInr).toBe(5160);
    expect(report.netAnnualFinancialGainInr).toBe(12000 - 5160);
    expect(report.isRiderEconomicallyViable).toBe(true);
    expect(report.breakEvenConsultationsPerYear).toBe(6);
  });

  it('flags unviable rider when outpatient spending is too low', () => {
    const report = calculateHealthOpdCostBenefit({
      annualOpdRiderPremiumInr: 10000,
      annualCoverageLimitInr: 15000,
      estimatedAnnualOutpatientSpendInr: 2000,
      taxSlabRatePct: 30,
    });

    expect(report.isRiderEconomicallyViable).toBe(false);
    expect(report.netAnnualFinancialGainInr).toBeLessThan(0);
  });
});
