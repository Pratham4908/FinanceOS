import { calculateSection80jjaDeduction } from '../lib/section80jjaWasteManagementRules';

describe('Feature 331: Section 80JJA Biodegradable Waste Profit Deduction Engine', () => {
  it('approves 100% deduction for biogas & bio-fertilizer plant within 5-year holiday', () => {
    const res = calculateSection80jjaDeduction({
      outputCategory: 'BIO_GAS',
      isFeedstockBiodegradable: true,
      yearsSinceBusinessCommencement: 2, // Year 2 of 5
      netProfitsFromWasteBusiness: 2500000,
      grossTotalIncome: 4000000,
      taxSlabRate: 0.25,
    });

    expect(res.isEligible).toBe(true);
    expect(res.deductibleAmount).toBe(2500000);
    expect(res.remainingTaxableIncome).toBe(1500000);
    expect(res.taxSaved).toBe(Math.round(2500000 * 0.25 * 1.04));
    expect(res.consecutiveYearsRemaining).toBe(3);
  });

  it('strictly disqualifies non-biodegradable or plastic recycling from Section 80JJA', () => {
    const res = calculateSection80jjaDeduction({
      outputCategory: 'PLASTIC_OR_EWASTE_RECYCLING',
      isFeedstockBiodegradable: false,
      yearsSinceBusinessCommencement: 1,
      netProfitsFromWasteBusiness: 1800000,
      grossTotalIncome: 3000000,
      taxSlabRate: 0.25,
    });

    expect(res.isEligible).toBe(false);
    expect(res.deductibleAmount).toBe(0);
    expect(res.disqualificationReason).toContain('strictly applies to bio-degradable waste');
  });

  it('disqualifies businesses operating beyond the 5 consecutive assessment years window', () => {
    const res = calculateSection80jjaDeduction({
      outputCategory: 'POWER_GENERATION',
      isFeedstockBiodegradable: true,
      yearsSinceBusinessCommencement: 6, // Year 6 > 5 years
      netProfitsFromWasteBusiness: 5000000,
      grossTotalIncome: 8000000,
      taxSlabRate: 0.25,
    });

    expect(res.isEligible).toBe(false);
    expect(res.deductibleAmount).toBe(0);
    expect(res.disqualificationReason).toContain('limited to 5 consecutive assessment years');
  });

  it('caps deduction at Gross Total Income', () => {
    const res = calculateSection80jjaDeduction({
      outputCategory: 'BIO_FERTILIZER_OR_PESTICIDE',
      isFeedstockBiodegradable: true,
      yearsSinceBusinessCommencement: 3,
      netProfitsFromWasteBusiness: 6000000,
      grossTotalIncome: 4500000, // Income lower than profits due to losses elsewhere
      taxSlabRate: 0.3,
    });

    expect(res.isEligible).toBe(true);
    expect(res.deductibleAmount).toBe(4500000);
    expect(res.remainingTaxableIncome).toBe(0);
  });
});
