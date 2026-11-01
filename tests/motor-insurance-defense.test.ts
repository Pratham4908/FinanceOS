import { calculateMotorInsuranceDefense, TPPD_MAX_LIMIT_INR } from '../lib/motorInsuranceDefense';

describe('Motor Vehicle Third-Party Insurance Mandate Engine', () => {
  it('calculates IRDAI TP premium and statutory Section 196 penalty avoidance', () => {
    const report = calculateMotorInsuranceDefense({
      vehicleCategory: 'PRIVATE_CAR_1000_TO_1500CC',
      isFirstOffense: true,
      hasCpaCoverSelected: true,
    });

    expect(report.irdaiAnnualTpPremiumInr).toBe(3416);
    expect(report.cpaCoverCostInr).toBe(330);
    expect(report.section196FineAvoidedInr).toBe(2000);
    expect(report.thirdPartyPropertyDamageCoverInr).toBe(TPPD_MAX_LIMIT_INR);
    expect(report.unlimitedBodilyInjuryProtection).toContain('UNLIMITED');
  });

  it('reflects ₹4,000 fine avoidance for subsequent offense', () => {
    const report = calculateMotorInsuranceDefense({
      vehicleCategory: 'TWO_WHEELER',
      isFirstOffense: false,
    });

    expect(report.section196FineAvoidedInr).toBe(4000);
  });
});
