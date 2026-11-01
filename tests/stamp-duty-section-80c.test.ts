import { calculateStampDuty80C, SECTION_80C_MAX_CAP } from '../lib/stampDutySection80c';

describe('calculateStampDuty80C (Feature 132)', () => {
  it('allows stamp duty & registration deduction against available 80C headroom', () => {
    const report = calculateStampDuty80C({
      stampDutyPaidInr: 250000,
      registrationChargesPaidInr: 30000,
      isResidentialProperty: true,
      isUnderConstructionWithoutPossession: false,
      existingSection80cUtilizedInr: 50000, // 1.5L - 50k = 1.0L available
      taxSlabRatePct: 30,
    });

    expect(report.isEligibleUnder80c).toBe(true);
    expect(report.totalTransferExpenseInr).toBe(280000);
    expect(report.eligible80cDeductionInr).toBe(100000);
    expect(report.remainingSection80cHeadroomInr).toBe(0);
    expect(report.taxSavedInr).toBe(Math.round(100000 * 0.312));
    expect(report.lockInWarning).toContain('Statutory 5-Year Lock-In');
  });

  it('rejects commercial property transfer expenses', () => {
    const report = calculateStampDuty80C({
      stampDutyPaidInr: 150000,
      registrationChargesPaidInr: 20000,
      isResidentialProperty: false,
      isUnderConstructionWithoutPossession: false,
    });

    expect(report.isEligibleUnder80c).toBe(false);
    expect(report.eligible80cDeductionInr).toBe(0);
  });
});

