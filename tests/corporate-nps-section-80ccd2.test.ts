import { calculateCorporateNps } from '../lib/corporateNpsSection80ccd2';

describe('Corporate NPS Section 80CCD(2) Arbitrage Engine', () => {
  it('applies 14% deduction under Budget 2024 New Tax Regime for private sector employee', () => {
    const report = calculateCorporateNps({
      annualBasicPlusDaInr: 1500000, // ₹15 Lakhs
      taxRegime: 'NEW_TAX_REGIME_BUDGET_2024',
      sector: 'PRIVATE_SECTOR',
      taxSlabRatePct: 30,
    });

    expect(report.eligibleContributionPercentagePct).toBe(14);
    expect(report.maxEmployerContributionInr).toBe(210000); // 14% of 15L
    expect(report.taxablePerquisiteExcessInr).toBe(0);
    expect(report.annualTaxSavedInr).toBe(Math.round(210000 * 0.30 * 1.04));
  });

  it('detects Section 17(2)(vii) perquisite breach when combined with high employer PF', () => {
    const report = calculateCorporateNps({
      annualBasicPlusDaInr: 4000000,
      taxRegime: 'NEW_TAX_REGIME_BUDGET_2024',
      otherEmployerContributionsPfSuperannuationInr: 500000,
    });

    // 14% of 40L = 5,60,000. Total = 5,60,000 + 5,00,000 = 10,60,000. Excess = 10,60,000 - 7,50,000 = 3,10,000
    expect(report.maxEmployerContributionInr).toBe(560000);
    expect(report.taxablePerquisiteExcessInr).toBe(310000);
  });
});
