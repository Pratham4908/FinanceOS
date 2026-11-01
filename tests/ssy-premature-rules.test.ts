import { evaluateSsyPrematureClosure } from "../lib/ssyPrematureRules";

describe("Sukanya Samriddhi Yojana (SSY) Premature Rules (Feature 188)", () => {
  it("should permit full maturity after 21 years", () => {
    const res = evaluateSsyPrematureClosure({
      yearsSinceOpening: 21,
      girlAgeAtClosure: 22,
      closureReason: "MATURITY_21_YEARS",
      accumulatedBalance: 4500000,
      contractRate: 8.2,
    });
    expect(res.isClosurePermitted).toBe(true);
    expect(res.closureCategory).toBe("PERMITTED_FULL_INTEREST");
    expect(res.taxExemptionStatus).toBe("EXEMPT_SECTION_10_11A");
    expect(res.finalPayableAmount).toBe(4500000);
  });

  it("should allow premature closure on death of girl child with full interest", () => {
    const res = evaluateSsyPrematureClosure({
      yearsSinceOpening: 4,
      girlAgeAtClosure: 10,
      closureReason: "DEATH_OF_GIRL_CHILD",
      accumulatedBalance: 600000,
      contractRate: 8.2,
    });
    expect(res.isClosurePermitted).toBe(true);
    expect(res.closureCategory).toBe("PERMITTED_FULL_INTEREST");
    expect(res.finalPayableAmount).toBe(600000);
  });

  it("should reject marriage closure if girl age is under 18", () => {
    const res = evaluateSsyPrematureClosure({
      yearsSinceOpening: 10,
      girlAgeAtClosure: 17,
      closureReason: "MARRIAGE_AFTER_18",
      accumulatedBalance: 1200000,
      contractRate: 8.2,
    });
    expect(res.isClosurePermitted).toBe(false);
    expect(res.closureCategory).toBe("REJECTED_UNAUTHORIZED");
  });

  it("should accept marriage closure if girl age is 18 or above", () => {
    const res = evaluateSsyPrematureClosure({
      yearsSinceOpening: 12,
      girlAgeAtClosure: 19,
      closureReason: "MARRIAGE_AFTER_18",
      accumulatedBalance: 1800000,
      contractRate: 8.2,
    });
    expect(res.isClosurePermitted).toBe(true);
    expect(res.closureCategory).toBe("PERMITTED_FULL_INTEREST");
  });

  it("should reject compassionate closure before 5 completed years", () => {
    const res = evaluateSsyPrematureClosure({
      yearsSinceOpening: 3,
      girlAgeAtClosure: 8,
      closureReason: "COMPASSIONATE_MEDICAL_OR_GUARDIAN_DEATH",
      accumulatedBalance: 300000,
      contractRate: 8.2,
    });
    expect(res.isClosurePermitted).toBe(false);
    expect(res.closureCategory).toBe("REJECTED_UNAUTHORIZED");
  });

  it("should permit compassionate closure after 5 completed years", () => {
    const res = evaluateSsyPrematureClosure({
      yearsSinceOpening: 6,
      girlAgeAtClosure: 12,
      closureReason: "COMPASSIONATE_MEDICAL_OR_GUARDIAN_DEATH",
      accumulatedBalance: 750000,
      contractRate: 8.2,
    });
    expect(res.isClosurePermitted).toBe(true);
    expect(res.closureCategory).toBe("PERMITTED_COMPASSIONATE");
    expect(res.finalPayableAmount).toBe(750000);
  });

  it("should reject discretionary premature closure", () => {
    const res = evaluateSsyPrematureClosure({
      yearsSinceOpening: 7,
      girlAgeAtClosure: 14,
      closureReason: "VOLUNTARY_DISCRETIONARY",
      accumulatedBalance: 800000,
      contractRate: 8.2,
    });
    expect(res.isClosurePermitted).toBe(false);
    expect(res.closureCategory).toBe("REJECTED_UNAUTHORIZED");
  });
});
