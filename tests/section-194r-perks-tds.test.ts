import { calculateSection194rTds, SECTION_194R_THRESHOLD_INR } from '../lib/section194rPerksTds';

describe('calculateSection194rTds (Feature 133)', () => {
  it('triggers 10% TDS when business gift / incentive exceeds ₹20,000 threshold', () => {
    const report = calculateSection194rTds({
      perquisiteFairMarketValueInr: 80000,
      perquisiteType: 'ELECTRONICS_GIFT',
      isInKindOnly: true,
      cumulativeFinancialYearPerksInr: 0,
      providerGrossesUpTds: false,
    });

    expect(report.isTdsMandatory).toBe(true);
    expect(report.tdsRatePct).toBe(10);
    expect(report.baseTdsDeductionInr).toBe(8000);
    expect(report.complianceRule).toContain('In-kind perquisite requires 10% TDS');
  });

  it('calculates grossed up TDS when provider bears tax under CBDT guidelines', () => {
    const report = calculateSection194rTds({
      perquisiteFairMarketValueInr: 90000,
      isInKindOnly: true,
      providerGrossesUpTds: true,
    });

    // 90,000 / 0.90 * 0.10 = 10,000
    expect(report.grossedUpTdsAmountInr).toBe(10000);
  });

  it('exempts perks under ₹20,000 cumulative limit', () => {
    const report = calculateSection194rTds({
      perquisiteFairMarketValueInr: 15000,
      isInKindOnly: false,
      cumulativeFinancialYearPerksInr: 0,
    });

    expect(report.isTdsMandatory).toBe(false);
    expect(report.baseTdsDeductionInr).toBe(0);
  });
});

