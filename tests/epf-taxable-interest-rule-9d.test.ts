import { calculateEpfRule9dTaxSplit } from '../lib/epfTaxableInterestRule9d';

describe('Feature 231: EPF ₹2.5L Contribution Taxable Interest Split (Rule 9D)', () => {
  it('should split contribution into non-taxable and taxable buckets when exceeding ₹2.5 Lakhs', () => {
    const res = calculateEpfRule9dTaxSplit({
      financialYear: '2024-25',
      annualEmployeeContributionInFy: 400000,
      hasEmployerContribution: true,
      epfInterestRatePercent: 8.25,
      employeeTaxSlabRatePercent: 30,
    });

    expect(res.statutoryThreshold).toBe(250000);
    expect(res.nonTaxableContributionPortion).toBe(250000);
    expect(res.taxableContributionExcessPortion).toBe(150000);
    expect(res.interestOnNonTaxablePortion).toBe(Math.round(250000 * 0.0825));
    expect(res.interestOnTaxableExcessPortion).toBe(Math.round(150000 * 0.0825)); // 12,375
    expect(res.taxPayableOnInterest).toBe(Math.round(12375 * 0.312));
  });

  it('should apply higher ₹5 Lakhs threshold when there is no employer contribution', () => {
    const res = calculateEpfRule9dTaxSplit({
      financialYear: '2024-25',
      annualEmployeeContributionInFy: 450000,
      hasEmployerContribution: false, // Govt employee without employer share
      epfInterestRatePercent: 8.25,
      employeeTaxSlabRatePercent: 30,
    });

    expect(res.statutoryThreshold).toBe(500000);
    expect(res.nonTaxableContributionPortion).toBe(450000);
    expect(res.taxableContributionExcessPortion).toBe(0);
    expect(res.interestOnTaxableExcessPortion).toBe(0);
    expect(res.taxPayableOnInterest).toBe(0);
  });
});

