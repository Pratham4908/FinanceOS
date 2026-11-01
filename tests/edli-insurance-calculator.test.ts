import { calculateEdliCover, EDLI_MAX_COVER_INR, EDLI_MIN_COVER_INR } from '../lib/edliInsuranceCalculator';

describe('EPFO EDLI Sovereign Insurance Cover Engine', () => {
  it('calculates maximum statutory cover of ₹7,00,000 for standard basic wage and high EPF balance', () => {
    const report = calculateEdliCover({
      monthlyBasicPlusDaInr: 35000, // Capped at ₹15,000
      averageEpfBalancePast12MonthsInr: 500000,
      serviceDurationMonths: 36,
    });

    expect(report.statutoryCappedWageInr).toBe(15000);
    expect(report.wageMultiplierComponentInr).toBe(525000); // 35 * 15,000
    expect(report.pfBalanceBonusComponentInr).toBe(175000); // Capped at 1.75L
    expect(report.finalAssuredCoverInr).toBe(EDLI_MAX_COVER_INR); // 7,00,000
    expect(report.statutoryPremiumCostToEmployeeInr).toBe(0);
  });

  it('enforces minimum guaranteed ₹2,50,000 cover for >= 12 months service duration', () => {
    const report = calculateEdliCover({
      monthlyBasicPlusDaInr: 5000,
      averageEpfBalancePast12MonthsInr: 10000,
      serviceDurationMonths: 18,
    });

    expect(report.minimumCoverGuaranteeApplied).toBe(true);
    expect(report.finalAssuredCoverInr).toBe(EDLI_MIN_COVER_INR);
  });
});
