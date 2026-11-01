import { modelTermInsurancePayout } from '../lib/termInsurancePayoutModel';

describe('modelTermInsurancePayout (Feature 144)', () => {
  it('correctly structures 50% lump sum + 10-year escalating monthly income for ₹1.5 Cr cover', () => {
    const report = modelTermInsurancePayout({
      totalSumAssuredInr: 15000000, // 1.5 Cr
      lumpSumPercentage: 50,
      monthlyIncomeTenureYears: 10,
      annualMonthlyIncomeEscalationPct: 10,
    });

    expect(report.totalSumAssuredInr).toBe(15000000);
    expect(report.upfrontLumpSumInr).toBe(7500000); // 50% = 75 Lakhs
    expect(report.nomineeFinancialRunwayYears).toBe(10);
    expect(report.initialMonthlyIncomeInr).toBeGreaterThan(35000);
    expect(report.terminalYearMonthlyIncomeInr).toBeGreaterThan(report.initialMonthlyIncomeInr * 2);
    expect(report.totalMonthlyPayoutsDeliveredInr).toBeCloseTo(7500000, -2);
    expect(report.protectionVerdict).toContain('upfront debt-clearance cash');
  });
});

