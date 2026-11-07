import {
  evaluateApyEnrollment,
  getMonthlyContributionForTier,
} from "../lib/apyPensionTiersRules";

describe("Feature 295: Atal Pension Yojana (APY) Guaranteed Tiers & Tax-Payer Proviso", () => {
  it("should calculate correct contribution and nominee corpus for age 18 and ₹5,000 tier", () => {
    const res = evaluateApyEnrollment({
      entryAgeYears: 18,
      targetPensionTier: 5000,
      isIncomeTaxPayer: false,
      joinedOnOrAfterOct2022: true,
    });

    expect(res.isEligibleToJoin).toBe(true);
    expect(res.yearsOfContributionUntilAge60).toBe(42);
    expect(res.indicativeNomineeCorpusReturn).toBe(850000); // ₹8.5 Lakhs
    expect(res.monthlyContributionAmount).toBe(210); // 42 * 5
    expect(res.sovereignGuarantees.length).toBe(4);
  });

  it("should disqualify income-tax payers joining on or after Oct 1, 2022", () => {
    const res = evaluateApyEnrollment({
      entryAgeYears: 28,
      targetPensionTier: 5000,
      isIncomeTaxPayer: true, // Income tax payer
      joinedOnOrAfterOct2022: true, // Post Oct 1, 2022
    });

    expect(res.isEligibleToJoin).toBe(false);
    expect(res.disqualificationNotice).toContain("Oct 1, 2022 Amendment");
  });

  it("should allow grandfathered income-tax payers who joined before Oct 1, 2022", () => {
    const res = evaluateApyEnrollment({
      entryAgeYears: 30,
      targetPensionTier: 3000,
      isIncomeTaxPayer: true,
      joinedOnOrAfterOct2022: false, // Grandfathered prior to Oct 1, 2022
    });

    expect(res.isEligibleToJoin).toBe(true);
    expect(res.indicativeNomineeCorpusReturn).toBe(510000);
  });

  it("should reject entry age outside 18-40 statutory bracket", () => {
    const res = evaluateApyEnrollment({
      entryAgeYears: 45, // Above 40
      targetPensionTier: 5000,
      isIncomeTaxPayer: false,
      joinedOnOrAfterOct2022: true,
    });

    expect(res.isEligibleToJoin).toBe(false);
    expect(res.disqualificationNotice).toContain("between 18 and 40 years");
  });
});

