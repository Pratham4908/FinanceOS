import { calculateApyPension } from "../lib/apyPensionCalculator";

describe("Atal Pension Yojana (APY) Guaranteed Pension Calculator", () => {
  it("calculates 42-year contribution and ₹8.5L nominee return for 18-year old aiming for ₹5,000/mo pension", () => {
    const report = calculateApyPension({
      entryAgeYears: 18,
      targetMonthlyPensionInr: 5000,
    });

    expect(report.isEligibleAgeRange).toBe(true);
    expect(report.contributionTenureYears).toBe(42);
    expect(report.monthlyContributionInr).toBe(210); // 42 * 5
    expect(report.guaranteedNomineeCorpusReturnInr).toBe(850000); // 8.5 Lakhs
    expect(report.annualPensionPayoutInr).toBe(60000); // 5k * 12
  });

  it("disallows enrollment for applicants over 40 years old", () => {
    const report = calculateApyPension({
      entryAgeYears: 45,
      targetMonthlyPensionInr: 5000,
    });

    expect(report.isEligibleAgeRange).toBe(false);
    expect(report.monthlyContributionInr).toBe(0);
    expect(report.complianceNotice).toContain("Ineligible: APY entry age must be between 18 and 40 years");
  });
});

