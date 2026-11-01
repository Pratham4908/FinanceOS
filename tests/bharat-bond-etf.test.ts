import { calculateBharatBondEtf, BHARAT_BOND_EXPENSE_RATIO_PCT } from '../lib/bharatBondEtf';

describe('calculateBharatBondEtf (Feature 125)', () => {
  it('calculates target maturity under Section 50AA post-2023 rules', () => {
    const report = calculateBharatBondEtf({
      investmentAmountInr: 500000,
      indicativeYtmPct: 7.5,
      tenorYears: 5,
      isPurchasedPreApril2023: false,
      taxSlabRatePct: 30,
    });

    expect(report.principalInr).toBe(500000);
    expect(report.estimatedMaturityInr).toBeGreaterThan(700000);
    expect(report.taxRegimeApplied).toBe('POST_2023_SLAB_RATE_50AA');
    expect(report.expenseRatioPct).toBe(BHARAT_BOND_EXPENSE_RATIO_PCT);
    expect(report.psuCreditQuality).toContain('AAA-rated Central Public Sector Enterprises');
  });

  it('applies indexation benefit for grandfathered pre-April 2023 units', () => {
    const report = calculateBharatBondEtf({
      investmentAmountInr: 500000,
      indicativeYtmPct: 7.5,
      tenorYears: 5,
      isPurchasedPreApril2023: true,
      taxSlabRatePct: 30,
    });

    expect(report.taxRegimeApplied).toBe('PRE_2023_INDEXATION_20PCT');
    // Pre-2023 indexation tax is significantly lower than 30% flat slab rate
    expect(report.estimatedTaxPayableInr).toBeLessThan(50000);
  });
});

