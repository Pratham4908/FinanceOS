import { calculateSection194icJdaTds } from '../lib/section194icJdaTds';

describe('Feature 230: Section 194-IC Joint Development Agreement TDS', () => {
  it('should deduct 10% TDS on monetary consideration and exclude in-kind flat share', () => {
    const res = calculateSection194icJdaTds({
      developerName: 'Prestige Builders Ltd',
      landownerName: 'Shri Sharma',
      totalMonetaryConsiderationPaid: 5000000,
      landownerHasValidPan: true,
      totalEstimatedMarketValueOfBuiltUpShareInKind: 20000000,
    });

    expect(res.isTdsApplicable).toBe(true);
    expect(res.tdsRatePercent).toBe(10.0);
    expect(res.tdsAmountWithheld).toBe(500000);
    expect(res.netMonetaryPayoutToLandowner).toBe(4500000);
    expect(res.inKindConsiderationExemptFromTds).toBe(20000000);
  });

  it('should apply 20% TDS under Section 206AA if landowner lacks PAN', () => {
    const res = calculateSection194icJdaTds({
      developerName: 'Godrej Properties',
      landownerName: 'Co-owner',
      totalMonetaryConsiderationPaid: 2000000,
      landownerHasValidPan: false,
      totalEstimatedMarketValueOfBuiltUpShareInKind: 8000000,
    });

    expect(res.tdsRatePercent).toBe(20.0);
    expect(res.tdsAmountWithheld).toBe(400000);
    expect(res.netMonetaryPayoutToLandowner).toBe(1600000);
  });
});

