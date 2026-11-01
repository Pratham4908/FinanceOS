import { calculateReverseMortgage } from '../lib/reverseMortgageCalculator';

describe('Reverse Mortgage Loan (RML) & Section 10(43) Exemption Engine', () => {
  it('calculates tax-free monthly annuity and 100% tax exemption under Section 10(43)', () => {
    const report = calculateReverseMortgage({
      propertyMarketValueInr: 12000000, // ₹1.2 Cr
      primaryBorrowerAgeYears: 65,
      loanTenureYears: 15,
      investorTaxSlabPct: 30,
    });

    expect(report.eligibleLtvPct).toBe(60);
    expect(report.maxEligibleLoanAmountInr).toBe(7200000); // 60% of 1.2 Cr
    expect(report.monthlyTaxFreeAnnuityInr).toBe(40000); // 72L / 180 months
    expect(report.annualTaxSavedVsPensionInr).toBeGreaterThan(140000);
    expect(report.section10_43TaxExemptStatus).toContain('Section 10(43)');
  });

  it('increases LTV for octogenarian senior citizens aged 80+', () => {
    const report = calculateReverseMortgage({
      propertyMarketValueInr: 10000000,
      primaryBorrowerAgeYears: 82,
      loanTenureYears: 10,
    });

    expect(report.eligibleLtvPct).toBe(80);
    expect(report.maxEligibleLoanAmountInr).toBe(8000000);
  });
});
