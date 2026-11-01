import { compareEvLoanVsStandardAutoLoan, SECTION_80EEB_MAX_ANNUAL_INTEREST_INR } from '../lib/evLoanVsAutoLoan';

describe('compareEvLoanVsStandardAutoLoan (Feature 140)', () => {
  it('correctly models 5-year Section 80EEB tax savings + fuel arbitrage for ₹12L loan', () => {
    const report = compareEvLoanVsStandardAutoLoan({
      vehicleCostInr: 1500000,
      loanAmountInr: 1200000,
      loanTenureYears: 5,
      interestRatePct: 9.0,
      annualRunningKm: 15000,
      petrolPricePerLiterInr: 105,
      petrolMileageKmpl: 13,
      evElectricityCostPerUnitInr: 8,
      evEfficiencyKmPerKwh: 7,
      taxSlabRatePct: 30,
    });

    expect(report.loanAmountInr).toBe(1200000);
    expect(report.annual80eebTaxSavedInr).toBeGreaterThan(15000);
    expect(report.cumulative5Year80eebTaxSavedInr).toBeGreaterThan(80000);
    expect(report.annualFuelSavingsInr).toBeGreaterThan(90000); // ~₹1 Lakh/year saved on fuel
    expect(report.cumulative5YearFuelSavingsInr).toBeGreaterThan(450000);
    expect(report.total5YearEvFinancialAdvantageInr).toBeGreaterThan(500000); // > ₹5 Lakhs total advantage!
    expect(report.verdict).toContain('Section 80EEB tax shields');
  });
});

