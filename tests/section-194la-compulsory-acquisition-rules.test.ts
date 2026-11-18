import { calculateSection194laTds } from '../lib/section194laCompulsoryAcquisitionRules';

describe('Feature 317: Section 194-LA Compulsory Acquisition TDS & Compensation Matrix', () => {
  it('deducts 10% TDS on commercial property compensation exceeding ₹2,50,000 with PAN', () => {
    const res = calculateSection194laTds({
      propertyType: 'RESIDENTIAL_OR_COMMERCIAL',
      isAcquiredUnderRfctlarrAct2013: false,
      compensationAmount: 5000000,
      hasValidPan: true,
      isResident: true,
    });

    expect(res.isTdsApplicable).toBe(true);
    expect(res.tdsRatePercent).toBe(10);
    expect(res.tdsAmount).toBe(500000);
    expect(res.netPayoutToOwner).toBe(4500000);
  });

  it('deducts 20% penal TDS when PAN is missing', () => {
    const res = calculateSection194laTds({
      propertyType: 'INDUSTRIAL',
      isAcquiredUnderRfctlarrAct2013: false,
      compensationAmount: 1000000,
      hasValidPan: false,
      isResident: true,
    });

    expect(res.isTdsApplicable).toBe(true);
    expect(res.tdsRatePercent).toBe(20);
    expect(res.tdsAmount).toBe(200000);
    expect(res.netPayoutToOwner).toBe(800000);
  });

  it('exempts compensation below ₹2,50,000 threshold', () => {
    const res = calculateSection194laTds({
      propertyType: 'RESIDENTIAL_OR_COMMERCIAL',
      isAcquiredUnderRfctlarrAct2013: false,
      compensationAmount: 250000,
      hasValidPan: true,
      isResident: true,
    });

    expect(res.isTdsApplicable).toBe(false);
    expect(res.tdsAmount).toBe(0);
    expect(res.netPayoutToOwner).toBe(250000);
  });

  it('exempts agricultural land completely from Section 194-LA', () => {
    const res = calculateSection194laTds({
      propertyType: 'AGRICULTURAL_LAND',
      isAcquiredUnderRfctlarrAct2013: false,
      compensationAmount: 15000000,
      hasValidPan: true,
      isResident: true,
    });

    expect(res.isTdsApplicable).toBe(false);
    expect(res.tdsAmount).toBe(0);
    expect(res.exemptionGround).toContain('Agricultural land is explicitly excluded');
  });

  it('exempts awards under Section 96 of RFCTLARR Act 2013 regardless of amount', () => {
    const res = calculateSection194laTds({
      propertyType: 'RESIDENTIAL_OR_COMMERCIAL',
      isAcquiredUnderRfctlarrAct2013: true,
      compensationAmount: 20000000,
      hasValidPan: true,
      isResident: true,
    });

    expect(res.isTdsApplicable).toBe(false);
    expect(res.tdsAmount).toBe(0);
    expect(res.exemptionGround).toContain('RFCTLARR Act, 2013');
  });
});
