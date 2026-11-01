import { calculateInsuranceSection10_10D, SEC_10_10D_ANNUAL_PREMIUM_CAP_INR } from '../lib/insuranceSection10_10d';

describe('calculateInsuranceSection10_10D (Feature 155)', () => {
  it('taxes post-2023 policy maturity when annual premium exceeds ₹5,00,000', () => {
    const report = calculateInsuranceSection10_10D({
      annualPremiumInr: 600000,
      policyTermYears: 10,
      premiumPayingTermYears: 10,
      estimatedMaturityProceedsInr: 9500000,
      isIssuedPostApril2023: true,
      isDeathClaim: false,
      taxSlabRatePct: 30,
    });

    expect(report.isMaturityTaxExempt).toBe(false);
    expect(report.totalPremiumsPaidInr).toBe(6000000); // 6L * 10
    expect(report.taxableNetIncomeInr).toBe(3500000); // 95L - 60L
    expect(report.tdsUnder194DaInr).toBe(175000); // 5% of 35L
    expect(report.estimatedTaxPayableInr).toBe(Math.round(3500000 * 0.312));
    expect(report.statutoryNotes).toContain('TAXABLE UNDER SECTION 56(2)(xiii)');
  });

  it('keeps 100% tax-free for death claims regardless of premium size', () => {
    const report = calculateInsuranceSection10_10D({
      annualPremiumInr: 1000000,
      policyTermYears: 10,
      premiumPayingTermYears: 10,
      estimatedMaturityProceedsInr: 12000000,
      isIssuedPostApril2023: true,
      isDeathClaim: true,
    });

    expect(report.isMaturityTaxExempt).toBe(true);
    expect(report.taxableNetIncomeInr).toBe(0);
    expect(report.statutoryNotes).toContain('Death benefit payout is 100% TAX-FREE');
  });

  it('keeps policies with premium <= ₹5,00,000 100% exempt', () => {
    const report = calculateInsuranceSection10_10D({
      annualPremiumInr: 450000,
      policyTermYears: 10,
      premiumPayingTermYears: 10,
      estimatedMaturityProceedsInr: 7000000,
      isIssuedPostApril2023: true,
      isDeathClaim: false,
    });

    expect(report.isMaturityTaxExempt).toBe(true);
    expect(report.taxableNetIncomeInr).toBe(0);
  });
});
