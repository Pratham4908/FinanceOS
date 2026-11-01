import { calculateEpfVpfTaxableBuckets, EPF_STATUTORY_EXEMPT_CAP_INR } from '../lib/epfVpfTaxableBucket';

describe('calculateEpfVpfTaxableBuckets (Feature 148)', () => {
  it('correctly segregates ₹4,00,000 contribution into ₹2.5L exempt and ₹1.5L taxable buckets', () => {
    const report = calculateEpfVpfTaxableBuckets({
      annualEmployeeContributionInr: 400000,
      isEmployerContributionPresent: true,
      epfDeclaredInterestRatePct: 8.25,
      taxSlabRatePct: 30,
    });

    expect(report.statutoryExemptLimitInr).toBe(EPF_STATUTORY_EXEMPT_CAP_INR);
    expect(report.nonTaxableBucketContributionInr).toBe(250000);
    expect(report.taxableBucketContributionInr).toBe(150000);
    expect(report.isExcessContributionPresent).toBe(true);
    // 250,000 * 0.0825 = 20,625
    expect(report.annualTaxFreeInterestInr).toBe(20625);
    // 150,000 * 0.0825 = 12,375
    expect(report.annualTaxableGrossInterestInr).toBe(12375);
    expect(report.epfoTdsDeductedInr).toBe(1238); // 10%
    expect(report.effectivePostTaxYieldOnExcessPct).toBeLessThan(6.0); // ~5.68%
    expect(report.assetAllocationAdvisory).toContain('Taxable Account (Rule 9D)');
  });

  it('keeps 100% tax-free when contribution is below ₹2,50,000', () => {
    const report = calculateEpfVpfTaxableBuckets({
      annualEmployeeContributionInr: 180000,
    });

    expect(report.isExcessContributionPresent).toBe(false);
    expect(report.taxableBucketContributionInr).toBe(0);
    expect(report.annualTaxableGrossInterestInr).toBe(0);
  });
});
