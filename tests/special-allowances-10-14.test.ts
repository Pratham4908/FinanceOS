import { calculateSpecialAllowances10_14 } from '../lib/specialAllowances10_14';

describe('calculateSpecialAllowances10_14 (Feature 124)', () => {
  it('correctly calculates CEA and Hostel allowance for 2 children', () => {
    const report = calculateSpecialAllowances10_14({
      numberOfChildren: 2,
      childrenLivingInHostelCount: 2,
      isPhysicallyChallenged: false,
      taxSlabRatePct: 30,
    });

    // CEA: 2 * 100 * 12 = 2400
    // Hostel: 2 * 300 * 12 = 7200
    // Total: 9600
    expect(report.eligibleChildrenCount).toBe(2);
    expect(report.annualEducationAllowanceExemptInr).toBe(2400);
    expect(report.annualHostelAllowanceExemptInr).toBe(7200);
    expect(report.totalAnnualExemptionInr).toBe(9600);
    expect(report.taxSavedInr).toBe(Math.round(9600 * 0.312));
  });

  it('adds Divyang transport allowance (₹3,200/mo = ₹38,400/yr)', () => {
    const report = calculateSpecialAllowances10_14({
      numberOfChildren: 0,
      isPhysicallyChallenged: true,
    });

    expect(report.annualTransportAllowanceExemptInr).toBe(38400);
    expect(report.totalAnnualExemptionInr).toBe(38400);
  });
});

