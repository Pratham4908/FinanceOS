import {
  evaluateSection80eeaDeduction,
  SEC_80EEA_MAX_PROPERTY_SDV,
  SEC_80EEA_MAX_DEDUCTION,
  SEC_24B_MAX_SELF_OCCUPIED,
  COMBINED_MAX_INTEREST_SHELTER,
} from "../lib/section80eeaAffordableHousingRules";

describe("Feature 296: Section 80EEA Affordable Housing Interest Deduction Rules", () => {
  it("should grant full combined ₹3.5L deduction (₹2L u/s 24b + ₹1.5L u/s 80EEA)", () => {
    const res = evaluateSection80eeaDeduction({
      loanSanctionDateIso: "2020-06-15",
      stampDutyValueOfProperty: 4200000, // <= ₹45L
      ownedAnyHouseOnSanctionDate: false,
      totalAnnualHomeLoanInterestPaid: 360000,
      claimingSection80EE: false,
      section24bInterestClaimed: 200000,
    });

    expect(res.isEligibleForSection80EEA).toBe(true);
    expect(res.section24bDeduction).toBe(200000);
    expect(res.section80eeaDeduction).toBe(150000);
    expect(res.totalCombinedInterestDeduction).toBe(350000);
    expect(res.unutilizedInterest).toBe(10000);
  });

  it("should deny Section 80EEA if stamp duty value exceeds ₹45 Lakhs", () => {
    const res = evaluateSection80eeaDeduction({
      loanSanctionDateIso: "2021-01-10",
      stampDutyValueOfProperty: 4800000, // > ₹45L
      ownedAnyHouseOnSanctionDate: false,
      totalAnnualHomeLoanInterestPaid: 250000,
      claimingSection80EE: false,
      section24bInterestClaimed: 200000,
    });

    expect(res.isEligibleForSection80EEA).toBe(false);
    expect(res.section80eeaDeduction).toBe(0);
    expect(res.section24bDeduction).toBe(200000);
    expect(res.disqualificationReasons.some((r) => r.includes("exceeds the statutory limit"))).toBe(
      true
    );
  });

  it("should deny Section 80EEA if loan was sanctioned after 31 March 2022", () => {
    const res = evaluateSection80eeaDeduction({
      loanSanctionDateIso: "2022-07-01", // After deadline
      stampDutyValueOfProperty: 4000000,
      ownedAnyHouseOnSanctionDate: false,
      totalAnnualHomeLoanInterestPaid: 250000,
      claimingSection80EE: false,
      section24bInterestClaimed: 200000,
    });

    expect(res.isEligibleForSection80EEA).toBe(false);
    expect(res.disqualificationReasons.some((r) => r.includes("between 1st April 2019 and 31st March 2022"))).toBe(
      true
    );
  });
});

