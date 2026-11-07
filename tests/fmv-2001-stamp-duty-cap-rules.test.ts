import { evaluateFmv2001BaseReset } from '../lib/fmv2001StampDutyCapRules';

describe('Feature 267: Section 55(2)(b)(ii) FMV 2001 Base Reset & SDV Cap Rules', () => {
  it('caps FMV as on April 1, 2001 at Stamp Duty Value for immovable property', () => {
    const res = evaluateFmv2001BaseReset({
      actualOriginalPurchaseCost: 150000,
      fairMarketValueAsOnApril1_2001: 3000000,
      stampDutyCircleRateAsOnApril1_2001: 2000000, // SDV is lower than FMV
      yearOfSaleCii: 363, // FY 2024-25
      isAssetImmovableLandOrBuilding: true,
    });

    expect(res.isFmvCappedByStampDutyValue).toBe(true);
    expect(res.adoptedBaseCostOfAcquisition).toBe(2000000);
    expect(res.indexedCostOfAcquisition).toBe(7260000); // 2,000,000 * 363 / 100
  });

  it('allows higher actual cost if historical cost exceeds FMV/SDV', () => {
    const res = evaluateFmv2001BaseReset({
      actualOriginalPurchaseCost: 2500000,
      fairMarketValueAsOnApril1_2001: 2000000,
      stampDutyCircleRateAsOnApril1_2001: 2200000,
      yearOfSaleCii: 363,
      isAssetImmovableLandOrBuilding: true,
    });

    expect(res.adoptedBaseCostOfAcquisition).toBe(2500000);
    expect(res.indexedCostOfAcquisition).toBe(9075000); // 2,500,000 * 363 / 100
  });
});

