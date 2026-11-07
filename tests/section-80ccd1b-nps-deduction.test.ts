import { calculateSection80ccd1bStack } from '../lib/section80ccd1bNpsDeduction';

describe('Feature 243: Section 80CCD(1B) Additional ₹50k NPS Stack', () => {
  it('should stack ₹50k under 80CCD(1B) and ₹1.5L under 80C for ₹2.0L total tax shield', () => {
    const res = calculateSection80ccd1bStack({
      npsTier1ContributionInFy: 70000,
      otherSection80cInvestments: 140000,
      npsTier1AmountClaimedUnder80ccd1: 0,
      taxRegime: 'OLD_TAX_REGIME',
      taxpayerSlabRatePercent: 30,
    });

    expect(res.isEligibleUnderRegime).toBe(true);
    expect(res.approved80ccd1bClaim).toBe(50000); // Max 50k routed to 80CCD(1B)
    expect(res.approved80cClaim).toBe(150000); // 140k other + 10k remaining NPS = 150k max 80C
    expect(res.totalCombinedDeductionClaimed).toBe(200000);
    expect(res.unutilizedNpsContribution).toBe(10000); // 210k total invested - 200k max = 10k unutilized
    expect(res.taxSavedEstimateAtSlab).toBe(Math.round(200000 * 0.312));
  });

  it('should disallow under New Tax Regime', () => {
    const res = calculateSection80ccd1bStack({
      npsTier1ContributionInFy: 50000,
      otherSection80cInvestments: 100000,
      npsTier1AmountClaimedUnder80ccd1: 0,
      taxRegime: 'NEW_TAX_REGIME',
    });

    expect(res.isEligibleUnderRegime).toBe(false);
    expect(res.totalCombinedDeductionClaimed).toBe(0);
  });
});

