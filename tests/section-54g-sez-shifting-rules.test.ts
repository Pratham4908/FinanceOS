import { calculateSection54gOr54gaExemption } from '../lib/section54gSezShiftingRules';

describe('Feature 332: Section 54G & Section 54GA Industrial Shifting Exemption', () => {
  it('approves 100% exemption under Section 54G when shifting to non-urban rural area', () => {
    const res = calculateSection54gOr54gaExemption({
      shiftingDestination: 'NON_URBAN_RURAL_AREA_54G',
      isShiftingFromDesignatedUrbanArea: true,
      totalCapitalGainsFromUrbanTransfer: 6000000,
      newMachineryPlantCost: 4000000,
      newLandBuildingCostOrConstruction: 2500000,
      actualShiftingAndRelocationExpenses: 500000,
      cgasDepositBeforeItrDueDate: 0,
    });

    expect(res.isEligible).toBe(true);
    expect(res.governingSection).toBe('54G');
    expect(res.totalEligibleReinvestment).toBe(7000000); // 40L + 25L + 5L = 70L > 60L
    expect(res.exemptCapitalGain).toBe(6000000);
    expect(res.taxableCapitalGain).toBe(0);
    expect(res.is100PercentExempt).toBe(true);
  });

  it('approves Section 54GA exemption when shifting from urban area to a Special Economic Zone (SEZ)', () => {
    const res = calculateSection54gOr54gaExemption({
      shiftingDestination: 'SPECIAL_ECONOMIC_ZONE_54GA',
      isShiftingFromDesignatedUrbanArea: true,
      totalCapitalGainsFromUrbanTransfer: 10000000,
      newMachineryPlantCost: 5000000,
      newLandBuildingCostOrConstruction: 3000000,
      actualShiftingAndRelocationExpenses: 1000000,
      cgasDepositBeforeItrDueDate: 0,
    });

    expect(res.isEligible).toBe(true);
    expect(res.governingSection).toBe('54GA');
    expect(res.totalEligibleReinvestment).toBe(9000000);
    expect(res.exemptCapitalGain).toBe(9000000);
    expect(res.taxableCapitalGain).toBe(1000000);
    expect(res.is100PercentExempt).toBe(false);
  });

  it('rejects claim if original industrial unit was not situated in a designated urban area', () => {
    const res = calculateSection54gOr54gaExemption({
      shiftingDestination: 'SPECIAL_ECONOMIC_ZONE_54GA',
      isShiftingFromDesignatedUrbanArea: false,
      totalCapitalGainsFromUrbanTransfer: 5000000,
      newMachineryPlantCost: 5000000,
      newLandBuildingCostOrConstruction: 0,
      actualShiftingAndRelocationExpenses: 0,
      cgasDepositBeforeItrDueDate: 0,
    });

    expect(res.isEligible).toBe(false);
    expect(res.governingSection).toBe('NONE');
    expect(res.disqualificationReason).toContain('designated urban area');
  });
});
