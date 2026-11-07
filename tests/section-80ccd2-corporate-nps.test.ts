import { calculateCorporateNpsSection80ccd2 } from '../lib/section80ccd2CorporateNps';

describe('Feature 253: Section 80CCD(2) Corporate NPS 14% / 10% Employer Contribution', () => {
  it('should grant 14% deduction in New Tax Regime for private employees under Budget 2024', () => {
    const res = calculateCorporateNpsSection80ccd2({
      annualBasicSalaryPlusDa: 2000000,
      employerNpsContributionAmount: 280000, // Exactly 14%
      employerEpfContributionAmount: 240000,
      employerSuperannuationContributionAmount: 0,
      isGovernmentEmployee: false,
      taxRegime: 'NEW_TAX_REGIME',
      employeeTaxSlabPercent: 30,
    });

    expect(res.isEligibleUnderRegime).toBe(true);
    expect(res.statutoryPercentageLimit).toBe(14.0);
    expect(res.approvedSection80ccd2Deduction).toBe(280000);
    expect(res.totalCombinedEmployerRetirementContributions).toBe(280000 + 240000); // 5,20,000 < 7.5L
    expect(res.taxablePerquisiteUnderSec17_2_vii).toBe(0);
  });

  it('should flag perquisite under Section 17(2)(vii) when combined employer contributions exceed ₹7.5 Lakhs', () => {
    const res = calculateCorporateNpsSection80ccd2({
      annualBasicSalaryPlusDa: 4000000,
      employerNpsContributionAmount: 500000,
      employerEpfContributionAmount: 350000, // Total = 8,50,000 > 7.5L
      employerSuperannuationContributionAmount: 0,
      isGovernmentEmployee: true,
      taxRegime: 'OLD_TAX_REGIME',
    });

    expect(res.statutoryPercentageLimit).toBe(14.0);
    expect(res.totalCombinedEmployerRetirementContributions).toBe(850000);
    expect(res.taxablePerquisiteUnderSec17_2_vii).toBe(100000); // 8.5L - 7.5L
  });
});

