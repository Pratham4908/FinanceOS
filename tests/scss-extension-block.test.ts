import { calculateScssExtensionBlock, SCSS_EXTENSION_BLOCK_YEARS } from '../lib/scssExtensionBlock';

describe('SCSS 3-Year Extension Block Optimizer Engine', () => {
  it('calculates quarterly yield and confirms 0% penalty when exited after 1 year', () => {
    const report = calculateScssExtensionBlock({
      maturedScssCorpusInr: 3000000,
      extensionInterestRatePct: 8.2,
      monthsElapsedSinceExtension: 18, // Exited after 18 months (> 1 year)
    });

    expect(report.extensionBlockYears).toBe(SCSS_EXTENSION_BLOCK_YEARS);
    expect(report.annualQuarterlyPayoutInr).toBe(246000);
    expect(report.perQuarterPayoutInr).toBe(61500);
    expect(report.total3YearExtensionInterestInr).toBe(738000); // 246k * 3
    expect(report.prematurePenaltyPct).toBe(0); // 0% penalty
    expect(report.prematureExitPenaltyAmountInr).toBe(0);
    expect(report.netPayoutOnPrematureExitInr).toBe(3000000);
  });

  it('applies 1% penalty if exited within the first year of extension', () => {
    const report = calculateScssExtensionBlock({
      maturedScssCorpusInr: 1000000,
      monthsElapsedSinceExtension: 6, // Exited in 6 months (< 1 year)
    });

    expect(report.prematurePenaltyPct).toBe(1.0);
    expect(report.prematureExitPenaltyAmountInr).toBe(10000); // 1% of 10L
    expect(report.netPayoutOnPrematureExitInr).toBe(990000);
  });
});
