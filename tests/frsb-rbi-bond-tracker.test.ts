import { calculateFrsbBond } from '../lib/frsbRbiBondTracker';

describe('calculateFrsbBond (Feature 121)', () => {
  it('correctly calculates 8.05% coupon (7.70% NSC + 0.35%) and semi-annual payments', () => {
    const report = calculateFrsbBond({
      investmentAmountInr: 1000000, // ₹10 Lakhs
      baseNscRatePct: 7.7,
      taxSlabRatePct: 30,
      investorAgeYears: 65,
    });

    expect(report.currentCouponRatePct).toBe(8.05);
    expect(report.annualGrossInterestInr).toBe(80500);
    expect(report.semiAnnualInterestInr).toBe(40250);
    expect(report.tdsApplicable).toBe(true);
    expect(report.prematureRedemptionEligibleAfterYears).toBe(6); // age 65 => 6 years
    expect(report.safetyRating).toContain('100% Sovereign backing');
  });

  it('allows 4-year premature redemption for super senior citizens (80+)', () => {
    const report = calculateFrsbBond({
      investmentAmountInr: 500000,
      investorAgeYears: 82,
    });
    expect(report.prematureRedemptionEligibleAfterYears).toBe(4);
  });
});

