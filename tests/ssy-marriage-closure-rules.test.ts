import {
  evaluateSsyMarriageClosure,
  SSY_MIN_MARRIAGE_AGE,
} from "../lib/ssyMarriageClosureRules";

describe("Feature 308: Sukanya Samriddhi Yojana (SSY) Marriage 100% Closure Rules", () => {
  it("should approve 100% tax-free closure when girl child is 20 and applied 15 days before marriage", () => {
    const res = evaluateSsyMarriageClosure({
      girlChildAgeYears: 20,
      accumulatedCorpusBalance: 3200000, // ₹32 Lakhs
      marriageDateIso: "2026-12-15",
      applicationDateIso: "2026-12-01", // 14 days before (-14 days)
      hasProofOfAge: true,
      hasMarriageAffidavit: true,
    });

    expect(res.isMarriageClosurePermitted).toBe(true);
    expect(res.isGirlChildEighteenOrOlder).toBe(true);
    expect(res.isWithinApplicationWindow).toBe(true);
    expect(res.totalMaturityProceedsDisbursed).toBe(3200000);
    expect(res.taxStatus).toContain("Section 10(11A)");
  });

  it("should deny closure if girl child is under 18 years on marriage date", () => {
    const res = evaluateSsyMarriageClosure({
      girlChildAgeYears: 17, // Under 18
      accumulatedCorpusBalance: 2000000,
      marriageDateIso: "2026-12-15",
      applicationDateIso: "2026-12-01",
      hasProofOfAge: true,
      hasMarriageAffidavit: true,
    });

    expect(res.isMarriageClosurePermitted).toBe(false);
    expect(res.isGirlChildEighteenOrOlder).toBe(false);
    expect(res.disqualificationReasons.some((r) => r.includes("at least 18 years"))).toBe(true);
  });

  it("should deny closure if application is submitted more than 1 month before marriage", () => {
    const res = evaluateSsyMarriageClosure({
      girlChildAgeYears: 21,
      accumulatedCorpusBalance: 2500000,
      marriageDateIso: "2026-12-15",
      applicationDateIso: "2026-10-01", // 75 days before (outside 30-day window)
      hasProofOfAge: true,
      hasMarriageAffidavit: true,
    });

    expect(res.isMarriageClosurePermitted).toBe(false);
    expect(res.isWithinApplicationWindow).toBe(false);
    expect(res.disqualificationReasons.some((r) => r.includes("not earlier than 1 month"))).toBe(true);
  });
});

