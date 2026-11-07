import {
  compareSection54Vs54ec,
  SEC_54_CAP,
  SEC_54EC_CAP,
  SEC_54EC_COUPON_RATE,
} from "../lib/section54vs54ecComparisonRules";

describe("Feature 299: Section 54 vs Section 54EC Capital Gain Reinvestment Engine", () => {
  it("should show Section 54 eligible for residential house with ₹10 Cr cap and 3-yr lock-in", () => {
    const res = compareSection54Vs54ec({
      longTermCapitalGainAmount: 20000000, // ₹2 Crores
      transferredAssetType: "RESIDENTIAL_HOUSE",
      taxSlabRatePercent: 20,
    });

    expect(res.section54Profile.isAssetEligible).toBe(true);
    expect(res.section54Profile.maxExemptionAllowed).toBe(20000000);
    expect(res.section54Profile.lockInPeriodYears).toBe(3);

    expect(res.section54ecProfile.isAssetEligible).toBe(true);
    expect(res.section54ecProfile.maxExemptionAllowed).toBe(SEC_54EC_CAP); // ₹50L cap
    expect(res.section54ecProfile.lockInPeriodYears).toBe(5);
  });

  it("should disqualify Section 54 when selling commercial building or land", () => {
    const res = compareSection54Vs54ec({
      longTermCapitalGainAmount: 6000000, // ₹60 Lakhs
      transferredAssetType: "LAND_OR_COMMERCIAL_BUILDING",
      taxSlabRatePercent: 20,
    });

    expect(res.section54Profile.isAssetEligible).toBe(false);
    expect(res.section54Profile.maxExemptionAllowed).toBe(0);

    expect(res.section54ecProfile.isAssetEligible).toBe(true);
    expect(res.section54ecProfile.maxExemptionAllowed).toBe(SEC_54EC_CAP);
    expect(res.optimalStrategyRecommendation).toContain("Section 54EC is your only choice");
  });
});

