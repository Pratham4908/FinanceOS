import { calculateVrsExemption, SEC_10_10C_MAX_CAP_INR } from '../lib/vrsTaxExemption';

describe('VRS Section 10(10C) Tax Exemption Engine', () => {
  it('claims maximum ₹5,00,000 exemption for eligible employee and calculates post-tax severance', () => {
    const report = calculateVrsExemption({
      vrsCompensationReceivedInr: 1800000,
      employeeAgeYears: 52,
      completedYearsOfService: 15,
      lastDrawnMonthlySalaryInr: 80000,
      monthsOfServiceRemaining: 48,
      taxSlabRatePct: 30,
    });

    expect(report.isEligibleForSection10_10C).toBe(true);
    expect(report.eligibleExemptionAmountInr).toBe(SEC_10_10C_MAX_CAP_INR); // ₹5,00,000
    expect(report.taxableVrsCompensationInr).toBe(1300000); // 18L - 5L
    expect(report.taxPayableAtSlabRateInr).toBe(Math.round(1300000 * 0.30 * 1.04));
    expect(report.netPostTaxVrsPayoutInr).toBe(1800000 - report.taxPayableAtSlabRateInr);
  });

  it('disqualifies claim if employee already claimed Section 10(10C) previously', () => {
    const report = calculateVrsExemption({
      vrsCompensationReceivedInr: 1000000,
      employeeAgeYears: 55,
      completedYearsOfService: 20,
      lastDrawnMonthlySalaryInr: 60000,
      monthsOfServiceRemaining: 36,
      hasClaimedVrsExemptionPreviously: true,
    });

    expect(report.isEligibleForSection10_10C).toBe(false);
    expect(report.eligibleExemptionAmountInr).toBe(0);
    expect(report.taxableVrsCompensationInr).toBe(1000000);
  });
});
