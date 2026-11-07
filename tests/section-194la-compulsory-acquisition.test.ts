import { evaluateLandAcquisitionTds } from '../lib/section194laCompulsoryAcquisition';

describe('Feature 265: Land Acquisition TDS Sentinel', () => {
  it('exempts RFCTLARR Act 2013 acquisition 100% from tax and TDS under Section 96', () => {
    const res = evaluateLandAcquisitionTds({
      compensationOrConsiderationAmount: 50000000,
      acquisitionType: 'COMPULSORY_GOVT_ACQUISITION_RFCTLARR',
      isAgriculturalLand: false,
      recipientHasValidPan: true,
    });

    expect(res.applicableSection).toBe('RFCTLARR_SECTION_96_EXEMPT');
    expect(res.isTdsApplicable).toBe(false);
    expect(res.tdsAmountToDeduct).toBe(0);
    expect(res.isCapitalGainTaxExempt).toBe(true);
    expect(res.netCompensationPayable).toBe(50000000);
  });

  it('differentiates Section 194LA (10%) from Section 194-IA (1%) for non-agricultural land', () => {
    const res194la = evaluateLandAcquisitionTds({
      compensationOrConsiderationAmount: 1000000,
      acquisitionType: 'COMPULSORY_ACQUISITION_OTHER_ACT',
      isAgriculturalLand: false,
      recipientHasValidPan: true,
    });
    expect(res194la.applicableSection).toBe('SECTION_194LA');
    expect(res194la.tdsRatePercent).toBe(10.0);
    expect(res194la.tdsAmountToDeduct).toBe(100000);

    const res194ia = evaluateLandAcquisitionTds({
      compensationOrConsiderationAmount: 6000000,
      acquisitionType: 'VOLUNTARY_SALE_TRANSFER',
      isAgriculturalLand: false,
      recipientHasValidPan: true,
    });
    expect(res194ia.applicableSection).toBe('SECTION_194_IA');
    expect(res194ia.tdsRatePercent).toBe(1.0);
    expect(res194ia.tdsAmountToDeduct).toBe(60000);
  });
});

