import { calculatePpfExtension } from '../lib/ppfBlockExtension';

describe('calculatePpfExtension (Feature 141)', () => {
  it('correctly calculates 5-year block extension with ₹1.5L annual contribution', () => {
    const report = calculatePpfExtension({
      maturedCorpusInr: 4000000, // ₹40 Lakhs matured PPF
      extensionMode: 'WITH_CONTRIBUTION',
      annualFreshContributionInr: 150000,
      extensionBlockCount: 1, // 5 years
      ppfInterestRatePct: 7.10,
      taxSlabRatePct: 30,
    });

    expect(report.extensionYears).toBe(5);
    expect(report.totalFreshDepositedInr).toBe(750000); // 1.5L * 5
    expect(report.projectedExtendedCorpusInr).toBeGreaterThan(6000000); // > ₹60 Lakhs
    expect(report.formHSubmissionMandatory).toBe(true);
    expect(report.maximumPermissibleWithdrawalInr).toBe(2400000); // 60% of 40L
    expect(report.cumulative80cTaxSavedInr).toBe(Math.round(750000 * 0.312));
    expect(report.advisoryRule).toContain('Form H must be submitted');
  });

  it('correctly models extension without contributions where 100% of balance is liquid', () => {
    const report = calculatePpfExtension({
      maturedCorpusInr: 4000000,
      extensionMode: 'WITHOUT_CONTRIBUTION',
      extensionBlockCount: 1,
      ppfInterestRatePct: 7.10,
    });

    expect(report.totalFreshDepositedInr).toBe(0);
    expect(report.formHSubmissionMandatory).toBe(false);
    expect(report.maximumPermissibleWithdrawalInr).toBe(4000000);
    expect(report.advisoryRule).toContain('No Form H needed');
  });
});

