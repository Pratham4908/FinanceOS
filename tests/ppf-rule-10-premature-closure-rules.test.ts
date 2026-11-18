import {
  evaluatePpfRule10PrematureClosure,
  PPF_PREMATURE_LOCKIN_YEARS,
  PPF_PREMATURE_PENALTY_PERCENT,
} from "../lib/ppfRule10PrematureClosureRules";

describe("Feature 315: Public Provident Fund (PPF) Rule 10 Premature Closure Rules", () => {
  it("should permit premature closure after 6 years for higher education with 1% penalty", () => {
    const res = evaluatePpfRule10PrematureClosure({
      financialYearsCompleted: 6,
      currentLedgerBalance: 850000,
      totalHistoricalInterestCredited: 250000,
      closureGround: "HIGHER_EDUCATION",
      hasMandatorySupportingDocuments: true,
    });

    expect(res.isPrematureClosurePermitted).toBe(true);
    expect(res.isFiveYearLockinCompleted).toBe(true);
    expect(res.totalInterestPenaltyRecovered).toBeGreaterThan(0);
    expect(res.netDisbursementPayout).toBe(850000 - res.totalInterestPenaltyRecovered);
    expect(res.isTaxFreeUnderSection10_11).toBe(true);
    expect(res.disqualificationReasons.length).toBe(0);
  });

  it("should prohibit premature closure before 5 years are completed", () => {
    const res = evaluatePpfRule10PrematureClosure({
      financialYearsCompleted: 3, // < 5 years
      currentLedgerBalance: 400000,
      totalHistoricalInterestCredited: 80000,
      closureGround: "SERIOUS_AILMENT",
      hasMandatorySupportingDocuments: true,
    });

    expect(res.isPrematureClosurePermitted).toBe(false);
    expect(res.isFiveYearLockinCompleted).toBe(false);
    expect(res.disqualificationReasons.some((r) => r.includes("before 5 full financial years"))).toBe(
      true
    );
  });

  it("should deny closure if unapproved grounds (e.g. house purchase / personal) are chosen", () => {
    const res = evaluatePpfRule10PrematureClosure({
      financialYearsCompleted: 7,
      currentLedgerBalance: 900000,
      totalHistoricalInterestCredited: 300000,
      closureGround: "OTHER", // Non-permitted ground
      hasMandatorySupportingDocuments: true,
    });

    expect(res.isPrematureClosurePermitted).toBe(false);
    expect(res.disqualificationReasons.some((r) => r.includes("exclusively allows"))).toBe(true);
  });
});

