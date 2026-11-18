import { calculateReverseMortgageTaxStatus } from '../lib/reverseMortgageSection10_43Rules';

describe('Feature 339: Reverse Mortgage Scheme Section 10(43) Tax Exemption Engine', () => {
  it('confirms 100% tax-free loan receipts and zero capital gains for eligible senior citizen', () => {
    const res = calculateReverseMortgageTaxStatus({
      borrowerAge: 68,
      spouseAge: 64,
      isResidentialSelfOccupiedProperty: true,
      propertyFairMarketValue: 15000000,
      monthlyDisbursementAmount: 35000,
      tenureYears: 15,
      lumpSumMedicalAdvanceTaken: 500000,
    });

    expect(res.isEligible).toBe(true);
    expect(res.monthlyInstallmentTaxFree).toBe(35000);
    expect(res.annualTaxFreeCashflow).toBe(420000); // 35k * 12
    expect(res.lumpSumAdvanceTaxFree).toBe(500000);
    expect(res.taxableIncomeAmount).toBe(0);
    expect(res.capitalGainsLiabilityDuringLifetime).toBe(0);
  });

  it('rejects borrower below minimum age 60', () => {
    const res = calculateReverseMortgageTaxStatus({
      borrowerAge: 58, // < 60
      isResidentialSelfOccupiedProperty: true,
      propertyFairMarketValue: 10000000,
      monthlyDisbursementAmount: 25000,
      tenureYears: 15,
      lumpSumMedicalAdvanceTaken: 0,
    });

    expect(res.isEligible).toBe(false);
    expect(res.disqualificationReason).toContain('minimum age of 60 years');
  });

  it('rejects commercial properties from Reverse Mortgage Scheme', () => {
    const res = calculateReverseMortgageTaxStatus({
      borrowerAge: 70,
      isResidentialSelfOccupiedProperty: false, // Commercial
      propertyFairMarketValue: 20000000,
      monthlyDisbursementAmount: 40000,
      tenureYears: 10,
      lumpSumMedicalAdvanceTaken: 0,
    });

    expect(res.isEligible).toBe(false);
    expect(res.disqualificationReason).toContain('strictly restricted to self-occupied residential property');
  });

  it('rejects joint applications where spouse is below age 55', () => {
    const res = calculateReverseMortgageTaxStatus({
      borrowerAge: 65,
      spouseAge: 52, // < 55
      isResidentialSelfOccupiedProperty: true,
      propertyFairMarketValue: 12000000,
      monthlyDisbursementAmount: 30000,
      tenureYears: 15,
      lumpSumMedicalAdvanceTaken: 0,
    });

    expect(res.isEligible).toBe(false);
    expect(res.disqualificationReason).toContain('spouse to be at least 55 years old');
  });
});
