import {
  calculateEpfProjection,
  CURRENT_EPF_RATE_PCT,
} from "../lib/epfProjector";

describe("Feature 49: EPF Passbook & 8.25% Interest Compounding Projector", () => {
  it("projects compounding EPF corpus from age 26 to 58 with salary increments", () => {
    const params = {
      currentAge: 26,
      currentEpfCorpus: 150000, // 1.5L initial
      basicSalaryMonthly: 45000, // 45k basic -> 5,400/mo employee EPF
      annualSalaryHikePct: 8, // 8% hike p.a.
      retirementAge: 58,
      annualEpfInterestPct: CURRENT_EPF_RATE_PCT,
    };

    const report = calculateEpfProjection(params);

    // Over 32 years, compounding @ 8.25% should cross ₹1.5 - ₹3 Crores!
    expect(report.finalCorpusAtRetirement).toBeGreaterThan(15000000); // > 1.5 Cr
    expect(report.totalInterestEarned).toBeGreaterThan(report.totalEmployeeContributed);
    expect(report.timeline.length).toBe(58 - 26 + 1);
    expect(report.interestToContributionRatio).toBeGreaterThan(1.0);
  });

  it("handles empty initial corpus starting afresh", () => {
    const freshParams = {
      currentAge: 22,
      currentEpfCorpus: 0,
      basicSalaryMonthly: 25000,
      annualSalaryHikePct: 5,
    };

    const report = calculateEpfProjection(freshParams);
    expect(report.finalCorpusAtRetirement).toBeGreaterThan(5000000); // > 50L
  });
});

