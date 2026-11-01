import { calculateGoldMonetizationScheme, GMS_MIN_DEPOSIT_GRAMS } from '../lib/goldMonetizationScheme';

describe('calculateGoldMonetizationScheme (Feature 147)', () => {
  it('correctly calculates 2.5% tax-free annual interest on 100 grams of gold in LTGD', () => {
    const report = calculateGoldMonetizationScheme({
      goldWeightGrams: 100,
      prevailingGoldRatePerGramInr: 7200,
      depositTenorOption: 'LONG_TERM_LTGD_15Y',
      investorTaxSlabPct: 30,
    });

    expect(report.goldWeightGrams).toBe(100);
    expect(report.initialGoldValuationInr).toBe(720000);
    expect(report.annualInterestRatePct).toBe(2.50);
    expect(report.annualInterestEarnedGrams).toBe(2.5); // 2.5 grams pure gold earned annually
    expect(report.annualCashInterestPaidInr).toBe(18000); // 2.5 * 7200
    expect(report.cumulativeInterestOverTenureInr).toBe(270000); // 18k * 15
    expect(report.taxSavedVsTaxableBondInr).toBeGreaterThan(80000);
    expect(report.capitalGainsTaxExemptStatus).toContain('100% EXEMPT from Capital Gains Tax');
  });

  it('clamps minimum deposit to 10 grams', () => {
    const report = calculateGoldMonetizationScheme({
      goldWeightGrams: 5,
    });
    expect(report.goldWeightGrams).toBe(GMS_MIN_DEPOSIT_GRAMS);
  });
});
