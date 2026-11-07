import { evaluateLifeInsuranceMaturityTds } from '../lib/section194daLifeInsuranceTdsRules';

describe('Feature 284: Section 194DA Life Insurance Maturity TDS Rules', () => {
  it('deducts 5% TDS strictly on the net income component for policies failing Section 10(10D)', () => {
    // Gross = 15L, Premiums = 9L -> Net Income = 6L. 5% TDS = 30,000
    const res = evaluateLifeInsuranceMaturityTds({
      grossMaturityPayoutAmount: 1500000,
      totalPremiumsPaidOverTerm: 900000,
      annualPremiumAmount: 180000, // 18% of sum assured (fails 10% cap)
      minimumSumAssured: 1000000,
      policyIssueDate: '2018-05-10',
      isDeathClaim: false,
      isIssuedPostApril2023TraditionalWithPremiumAbove5L: false,
      hasValidPan: true,
    });

    expect(res.isExemptUnderSection10_10D).toBe(false);
    expect(res.taxableNetIncomeComponent).toBe(600000);
    expect(res.isTdsApplicableUnderSection194DA).toBe(true);
    expect(res.tdsRatePercent).toBe(5.0);
    expect(res.tdsAmountToDeduct).toBe(30000); // 5% of 6,00,000
    expect(res.netPayoutToPolicyholder).toBe(1470000);
  });

  it('exempts death claims 100% from tax and TDS regardless of premium ratios', () => {
    const resDeath = evaluateLifeInsuranceMaturityTds({
      grossMaturityPayoutAmount: 5000000,
      totalPremiumsPaidOverTerm: 1000000,
      annualPremiumAmount: 500000,
      minimumSumAssured: 1000000,
      policyIssueDate: '2019-01-01',
      isDeathClaim: true,
      isIssuedPostApril2023TraditionalWithPremiumAbove5L: true,
      hasValidPan: true,
    });

    expect(resDeath.isExemptUnderSection10_10D).toBe(true);
    expect(resDeath.isTdsApplicableUnderSection194DA).toBe(false);
    expect(resDeath.tdsAmountToDeduct).toBe(0);
    expect(resDeath.netPayoutToPolicyholder).toBe(5000000);
  });
});

