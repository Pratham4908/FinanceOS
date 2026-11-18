import { calculateSection54dExemption } from '../lib/section54dIndustrialAcquisitionRules';

describe('Feature 328: Section 54D Industrial Land & Building Acquisition Exemption', () => {
  it('approves 100% exemption when reinvestment in new industrial asset exceeds capital gain', () => {
    const res = calculateSection54dExemption({
      isCompulsoryAcquisitionByGovernment: true,
      monthsOfPriorIndustrialUsage: 36, // 3 years > 2 years
      totalCapitalGainsFromAcquisition: 4500000,
      reinvestmentInNewIndustrialLandBuilding: 5000000,
      depositedInCapitalGainsAccountScheme: 0,
    });

    expect(res.isEligible).toBe(true);
    expect(res.is100PercentExempt).toBe(true);
    expect(res.exemptCapitalGain).toBe(4500000);
    expect(res.taxableCapitalGain).toBe(0);
  });

  it('allows partial exemption up to the amount reinvested plus CGAS deposit', () => {
    const res = calculateSection54dExemption({
      isCompulsoryAcquisitionByGovernment: true,
      monthsOfPriorIndustrialUsage: 28,
      totalCapitalGainsFromAcquisition: 8000000,
      reinvestmentInNewIndustrialLandBuilding: 3000000,
      depositedInCapitalGainsAccountScheme: 2000000, // Total reinvested = 50L
    });

    expect(res.isEligible).toBe(true);
    expect(res.totalEligibleReinvestment).toBe(5000000);
    expect(res.exemptCapitalGain).toBe(5000000);
    expect(res.taxableCapitalGain).toBe(3000000);
  });

  it('strictly disqualifies transfer if prior industrial usage is less than 24 months', () => {
    const res = calculateSection54dExemption({
      isCompulsoryAcquisitionByGovernment: true,
      monthsOfPriorIndustrialUsage: 18, // Less than 24 months
      totalCapitalGainsFromAcquisition: 2000000,
      reinvestmentInNewIndustrialLandBuilding: 2500000,
      depositedInCapitalGainsAccountScheme: 0,
    });

    expect(res.isEligible).toBe(false);
    expect(res.exemptCapitalGain).toBe(0);
    expect(res.disqualificationReason).toContain('at least 24 months (2 years) prior industrial usage');
  });

  it('rejects voluntary sales that are not compulsory acquisitions', () => {
    const res = calculateSection54dExemption({
      isCompulsoryAcquisitionByGovernment: false,
      monthsOfPriorIndustrialUsage: 48,
      totalCapitalGainsFromAcquisition: 3000000,
      reinvestmentInNewIndustrialLandBuilding: 3000000,
      depositedInCapitalGainsAccountScheme: 0,
    });

    expect(res.isEligible).toBe(false);
    expect(res.disqualificationReason).toContain('exclusively restricted to compulsory acquisition');
  });
});
