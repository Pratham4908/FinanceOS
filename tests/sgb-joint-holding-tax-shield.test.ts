import { calculateSgbJointHoldingTaxAllocation } from '../lib/sgbJointHoldingTaxShield';

describe('Feature 229: SGB Joint Holding Tax & Quota Shield', () => {
  it('should assign 4kg quota solely to primary applicant leaving secondary holder quota intact', () => {
    const res = calculateSgbJointHoldingTaxAllocation({
      totalGramsHeldJointly: 4000,
      primaryApplicantInvestedSharePercent: 50,
      secondaryApplicantInvestedSharePercent: 50,
      goldIssuePricePerGram: 5000,
      isRedeemedViaRbiWindow: true,
      primaryHolderTaxSlabPercent: 30,
      secondaryHolderTaxSlabPercent: 20,
    });

    expect(res.primaryHolderGramsAccountedUnderLimit).toBe(4000);
    expect(res.secondaryHolderGramsAccountedUnderLimit).toBe(0);
    expect(res.secondaryHolderRemainingIndividualQuotaGrams).toBe(4000);
    expect(res.totalAnnualCouponIncome).toBe(500000); // 4000g * 5000 * 2.5% = 5,00,000
    expect(res.primaryHolderCouponTaxableAmount).toBe(250000);
    expect(res.secondaryHolderCouponTaxableAmount).toBe(250000);
    expect(res.capitalGainsExemptionStatus).toBe('100%_TAX_FREE_SECTION_47_VIIC');
  });
});

