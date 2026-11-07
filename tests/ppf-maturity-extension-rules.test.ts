import { evaluatePpfMaturityExtension } from '../lib/ppfMaturityExtensionRules';

describe('Feature 244: PPF 15-Year Maturity Extension Rules', () => {
  it('should approve extension with contribution within 1 year and enforce 60% withdrawal cap', () => {
    const res = evaluatePpfMaturityExtension({
      balanceAtMaturity: 3000000,
      extensionMode: 'EXTENSION_WITH_CONTRIBUTION',
      monthsSinceMaturity: 8, // Within 12 months
      annualContributionPlanned: 150000,
      currentBlockYearsCompleted: 1,
      ppfInterestRatePercent: 7.1,
    });

    expect(res.isExtensionValid).toBe(true);
    expect(res.isOneYearFormWindowSatisfied).toBe(true);
    expect(res.maxWithdrawalAllowedInBlock).toBe(1800000); // 60% of 30,00,000 = 18,00,000
    expect(res.maximumPermissibleAnnualDeposit).toBe(150000);
    expect(res.projectedBalanceAfterFiveYears).toBeGreaterThan(4500000);
  });

  it('should reject contribution if Form 4 window > 12 months has elapsed', () => {
    const res = evaluatePpfMaturityExtension({
      balanceAtMaturity: 2500000,
      extensionMode: 'EXTENSION_WITH_CONTRIBUTION',
      monthsSinceMaturity: 15, // > 12 months
      annualContributionPlanned: 150000,
      currentBlockYearsCompleted: 2,
    });

    expect(res.isExtensionValid).toBe(false);
    expect(res.isOneYearFormWindowSatisfied).toBe(false);
    expect(res.maximumPermissibleAnnualDeposit).toBe(0);
  });

  it('should allow default extension without contribution with 100% withdrawal flexibility', () => {
    const res = evaluatePpfMaturityExtension({
      balanceAtMaturity: 4000000,
      extensionMode: 'EXTENSION_WITHOUT_CONTRIBUTION',
      monthsSinceMaturity: 24,
      currentBlockYearsCompleted: 2,
    });

    expect(res.isExtensionValid).toBe(true);
    expect(res.maxWithdrawalAllowedInBlock).toBe(4000000); // Up to 100%
    expect(res.maximumPermissibleAnnualDeposit).toBe(0);
  });
});

