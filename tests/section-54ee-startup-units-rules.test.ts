import {
  calculateSection54eeExemption,
  SECTION_54EE_CAP,
} from "../lib/section54eeStartupUnitsRules";

describe("Feature 348: Section 54EE Start-Up Fund Units Capital Gains Exemption", () => {
  it("grants exemption up to ₹50 Lakhs when invested within 6 months", () => {
    const res = calculateSection54eeExemption({
      isLongTermCapitalAsset: true,
      longTermCapitalGain: 8000000, // 80 Lakhs
      reinvestmentInNotifiedFundUnits: 6000000, // 60 Lakhs (capped at 50 Lakhs)
      monthsElapsedBeforeInvestment: 4,
      alreadyInvestedInCurrentOrSubsequentFy: 0,
      isUnitsPledgedOrSoldWithin3Years: false,
    });

    expect(res.isEligible).toBe(true);
    expect(res.eligibleInvestmentConsidered).toBe(5000000);
    expect(res.exemptCapitalGain).toBe(5000000);
    expect(res.taxableCapitalGain).toBe(3000000);
    expect(res.isExemptionRevokedDueToPledgeOrSale).toBe(false);
  });

  it("disqualifies investment made after 6 months", () => {
    const res = calculateSection54eeExemption({
      isLongTermCapitalAsset: true,
      longTermCapitalGain: 4000000,
      reinvestmentInNotifiedFundUnits: 4000000,
      monthsElapsedBeforeInvestment: 7, // > 6 months
      alreadyInvestedInCurrentOrSubsequentFy: 0,
      isUnitsPledgedOrSoldWithin3Years: false,
    });

    expect(res.isEligible).toBe(false);
    expect(res.exemptCapitalGain).toBe(0);
    expect(res.taxableCapitalGain).toBe(4000000);
  });

  it("revokes exemption and deems LTCG if units are pledged within 3 years", () => {
    const res = calculateSection54eeExemption({
      isLongTermCapitalAsset: true,
      longTermCapitalGain: 3000000,
      reinvestmentInNotifiedFundUnits: 3000000,
      monthsElapsedBeforeInvestment: 2,
      alreadyInvestedInCurrentOrSubsequentFy: 0,
      isUnitsPledgedOrSoldWithin3Years: true, // Breach!
    });

    expect(res.isEligible).toBe(true);
    expect(res.isExemptionRevokedDueToPledgeOrSale).toBe(true);
    expect(res.deemedCapitalGainInYearOfRevocation).toBe(3000000);
  });
});
