import { evaluateScssExtensionRules } from '../lib/scssThreeYearExtensionRules';

describe('Feature 238: SCSS 3-Year Extension Window (Rule 8)', () => {
  it('should approve 3-year extension and grant 0% penalty exit after 1 year in extension', () => {
    const res = evaluateScssExtensionRules({
      principalDepositAmount: 3000000,
      accountInitialMaturityDateIso: '2024-03-31',
      extensionApplicationDateIso: '2024-05-15', // Within 1 year
      monthsCompletedInExtensionPeriod: 14, // > 12 months in extension
      applicableInterestRatePercent: 8.2,
    });

    expect(res.isExtensionPermitted).toBe(true);
    expect(res.isWithinOneYearApplicationWindow).toBe(true);
    expect(res.extensionTenureYears).toBe(3);
    expect(res.quarterlyInterestPayout).toBe(61500); // 30L * 8.2% / 4 = 61,500
    expect(res.isPenaltyFreePrematureClosureAllowed).toBe(true);
    expect(res.applicablePrematurePenaltyPercent).toBe(0.0);
  });

  it('should charge 1% deduction if closed within first 12 months of extension', () => {
    const res = evaluateScssExtensionRules({
      principalDepositAmount: 1500000,
      accountInitialMaturityDateIso: '2024-01-01',
      extensionApplicationDateIso: '2024-03-01',
      monthsCompletedInExtensionPeriod: 6, // < 12 months
      applicableInterestRatePercent: 8.2,
    });

    expect(res.isExtensionPermitted).toBe(true);
    expect(res.isPenaltyFreePrematureClosureAllowed).toBe(false);
    expect(res.applicablePrematurePenaltyPercent).toBe(1.0);
  });

  it('should reject extension if application is made after 1 year from maturity', () => {
    const res = evaluateScssExtensionRules({
      principalDepositAmount: 2000000,
      accountInitialMaturityDateIso: '2023-01-01',
      extensionApplicationDateIso: '2024-03-01', // > 365 days
      monthsCompletedInExtensionPeriod: 0,
    });

    expect(res.isExtensionPermitted).toBe(false);
    expect(res.isWithinOneYearApplicationWindow).toBe(false);
  });
});

