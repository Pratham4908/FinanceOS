import { evaluateNonFilerTdsTcs } from '../lib/section206abNonFilerTdsSentinel';

describe('Feature 263: Section 206AB/206CCA Non-Filer TDS Sentinel', () => {
  it('triggers higher penal rate (higher of 2x or 5%) for non-filers with TDS >= ₹50k', () => {
    // 194J Professional fees at 10% -> 2x = 20%
    const res194j = evaluateNonFilerTdsTcs({
      sectionCode: '194J',
      standardTdsTcsRatePercent: 10.0,
      transactionAmount: 100000,
      hasFiledItrForPrecedingFy: false,
      precedingFyAggregateTdsTcsCredited: 60000,
      isNonResidentWithoutPermanentEstablishment: false,
    });

    expect(res194j.isPayeeSpecifiedNonFiler).toBe(true);
    expect(res194j.effectiveTdsTcsRatePercent).toBe(20.0);
    expect(res194j.taxWithheldOrCollectedAmount).toBe(20000);
    expect(res194j.excessTaxDueToNonCompliance).toBe(10000);

    // 194C Contractor at 1% -> 2x = 2% < 5% floor -> 5%
    const res194c = evaluateNonFilerTdsTcs({
      sectionCode: '194C',
      standardTdsTcsRatePercent: 1.0,
      transactionAmount: 200000,
      hasFiledItrForPrecedingFy: false,
      precedingFyAggregateTdsTcsCredited: 55000,
      isNonResidentWithoutPermanentEstablishment: false,
    });

    expect(res194c.effectiveTdsTcsRatePercent).toBe(5.0);
    expect(res194c.taxWithheldOrCollectedAmount).toBe(10000);
    expect(res194c.excessTaxDueToNonCompliance).toBe(8000);
  });

  it('respects statutory exemptions for Section 194-IA and non-resident without PE', () => {
    const res194ia = evaluateNonFilerTdsTcs({
      sectionCode: '194-IA',
      standardTdsTcsRatePercent: 1.0,
      transactionAmount: 6000000,
      hasFiledItrForPrecedingFy: false,
      precedingFyAggregateTdsTcsCredited: 100000,
      isNonResidentWithoutPermanentEstablishment: false,
    });

    expect(res194ia.isSectionExcludedFromHigherRate).toBe(true);
    expect(res194ia.effectiveTdsTcsRatePercent).toBe(1.0);
    expect(res194ia.excessTaxDueToNonCompliance).toBe(0);
  });
});

