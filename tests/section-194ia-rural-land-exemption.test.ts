import { evaluateSection194iaLandTds } from '../lib/section194iaRuralLandExemption';

describe('Feature 245: Section 194-IA Rural Agricultural Land TDS Exemption', () => {
  it('should grant 100% TDS exemption on rural agricultural land even for high consideration', () => {
    const res = evaluateSection194iaLandTds({
      totalAgreedConsideration: 25000000, // ₹2.5 Crores
      isAgriculturalLandInRevenueRecords: true,
      distanceFromNearestMunicipalityKm: 12.0, // 12 km (> 8 km limit)
      municipalityPopulationCount: 1500000, // > 10 Lakhs population
      hasValidSellerPan: true,
    });

    expect(res.isSection194iaTdsApplicable).toBe(false);
    expect(res.landClassification).toBe('RURAL_AGRICULTURAL_LAND');
    expect(res.isStatutoryCapitalAsset).toBe(false);
    expect(res.statutoryTdsRatePercent).toBe(0);
    expect(res.totalTdsDeductibleAmount).toBe(0);
    expect(res.netPayableToSeller).toBe(25000000);
  });

  it('should deduct 1% TDS on urban agricultural land situated within municipal buffer', () => {
    const res = evaluateSection194iaLandTds({
      totalAgreedConsideration: 8000000, // ₹80 Lakhs
      isAgriculturalLandInRevenueRecords: true,
      distanceFromNearestMunicipalityKm: 4.0, // 4 km (within 8 km limit)
      municipalityPopulationCount: 2000000,
      hasValidSellerPan: true,
    });

    expect(res.isSection194iaTdsApplicable).toBe(true);
    expect(res.landClassification).toBe('URBAN_AGRICULTURAL_LAND');
    expect(res.isStatutoryCapitalAsset).toBe(true);
    expect(res.statutoryTdsRatePercent).toBe(1.0);
    expect(res.totalTdsDeductibleAmount).toBe(80000); // 1% of 80L
    expect(res.netPayableToSeller).toBe(8000000 - 80000);
  });
});

