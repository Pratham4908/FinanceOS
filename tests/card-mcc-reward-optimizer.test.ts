import { evaluateMccReward } from '../lib/cardMccRewardOptimizer';

describe('evaluateMccReward (Feature 150)', () => {
  it('flags rent payments (MCC 6513) as a negative carry trap with 1% + 18% GST surcharge', () => {
    const report = evaluateMccReward({
      transactionAmountInr: 50000,
      merchantCategoryCodeOrName: 'rent',
    });

    expect(report.detectedMccCode).toBe('6513');
    expect(report.estimatedRewardValueInr).toBe(0);
    // 1% of 50,000 = 500 + 18% GST = 590
    expect(report.estimatedSurchargeFeeInr).toBe(590);
    expect(report.isNegativeCarryTrap).toBe(true);
    expect(report.recommendation).toContain('DO NOT USE CREDIT CARD');
  });

  it('rewards grocery shopping (MCC 5411) with accelerated 5% reward points', () => {
    const report = evaluateMccReward({
      transactionAmountInr: 10000,
      merchantCategoryCodeOrName: 'groceries',
    });

    expect(report.detectedMccCode).toBe('5411');
    expect(report.estimatedRewardValueInr).toBe(500); // 5% of 10,000
    expect(report.estimatedSurchargeFeeInr).toBe(0);
    expect(report.isNegativeCarryTrap).toBe(false);
  });
});
