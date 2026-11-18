import {
  calculateSection54fExemption,
  SECTION_54F_STATUTORY_CAP,
} from '../lib/section54fProportionalCapitalGainsRules';

describe('Feature 319: Section 54F Proportional Capital Gains Exemption Engine', () => {
  it('grants 100% exemption when cost of new house equals or exceeds net consideration', () => {
    const res = calculateSection54fExemption({
      transferredAssetType: 'VACANT_PLOT',
      netConsideration: 5000000,
      longTermCapitalGain: 3500000,
      costOfNewResidentialHouse: 5500000,
      existingResidentialHousesCount: 1,
    });

    expect(res.isEligible).toBe(true);
    expect(res.exemptCapitalGain).toBe(3500000);
    expect(res.taxableCapitalGain).toBe(0);
    expect(res.isCappedAt10Crores).toBe(false);
  });

  it('calculates proportional exemption when investment is less than net consideration', () => {
    // Net consideration: 1 Crore, LTCG: 60 Lakhs, Invested: 50 Lakhs (50%)
    // Exemption: 60 Lakhs * (50 Lakhs / 100 Lakhs) = 30 Lakhs
    const res = calculateSection54fExemption({
      transferredAssetType: 'COMMERCIAL_PROPERTY',
      netConsideration: 10000000,
      longTermCapitalGain: 6000000,
      costOfNewResidentialHouse: 5000000,
      existingResidentialHousesCount: 0,
    });

    expect(res.isEligible).toBe(true);
    expect(res.exemptCapitalGain).toBe(3000000);
    expect(res.taxableCapitalGain).toBe(3000000);
  });

  it('enforces Finance Act 2023 ₹10 Crore statutory cap on new house investment', () => {
    // Net consideration: 15 Crores, LTCG: 12 Crores, Cost of new house: 14 Crores (capped at 10 Crores)
    // Exemption: 12 Crores * (10 Crores / 15 Crores) = 8 Crores
    const res = calculateSection54fExemption({
      transferredAssetType: 'SHARES_SECURITIES',
      netConsideration: 150000000,
      longTermCapitalGain: 120000000,
      costOfNewResidentialHouse: 140000000,
      existingResidentialHousesCount: 1,
    });

    expect(res.isEligible).toBe(true);
    expect(res.isCappedAt10Crores).toBe(true);
    expect(res.eligibleInvestmentCapped).toBe(SECTION_54F_STATUTORY_CAP); // 10 Cr
    expect(res.exemptCapitalGain).toBe(80000000); // 8 Cr
    expect(res.taxableCapitalGain).toBe(40000000); // 4 Cr
  });

  it('strictly disqualifies taxpayers who already own more than 1 residential house', () => {
    const res = calculateSection54fExemption({
      transferredAssetType: 'GOLD_JEWELLERY',
      netConsideration: 4000000,
      longTermCapitalGain: 2000000,
      costOfNewResidentialHouse: 4000000,
      existingResidentialHousesCount: 2, // Owns 2 houses already
    });

    expect(res.isEligible).toBe(false);
    expect(res.exemptCapitalGain).toBe(0);
    expect(res.disqualificationReason).toContain('owns more than one residential house');
  });

  it('disqualifies transfer of a residential house under Section 54F (diverts to Section 54)', () => {
    const res = calculateSection54fExemption({
      transferredAssetType: 'RESIDENTIAL_HOUSE',
      netConsideration: 8000000,
      longTermCapitalGain: 4000000,
      costOfNewResidentialHouse: 8000000,
      existingResidentialHousesCount: 1,
    });

    expect(res.isEligible).toBe(false);
    expect(res.disqualificationReason).toContain('governed by Section 54');
  });
});
