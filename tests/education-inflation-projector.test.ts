import { calculateEducationCorpus } from "../lib/educationInflationProjector";

describe("Feature 71: College & Higher Education Inflation Projector", () => {
  it("projects ₹40 Lakhs tuition over 10 years for study abroad with double inflation", () => {
    const report = calculateEducationCorpus({
      currentTuitionCostInr: 4000000,
      yearsUntilAdmission: 10,
      destination: "study_abroad_usa_uk",
    });

    expect(report.destination).toBe("study_abroad_usa_uk");
    expect(report.inflationRatePct).toBe(11.5);
    // 40L at 11.5% for 10 years: 40L * (1.115)^10 = ~₹1.18 Crores!
    expect(report.futureRequiredCorpusInr).toBeGreaterThan(11000000);
    expect(report.costInflationMultiplier).toBeGreaterThan(2.7);

    // Monthly SIP required at 12%:
    expect(report.monthlySipRequiredInr).toBeGreaterThan(45000);
    expect(report.compoundedWealthGeneratedInr).toBeGreaterThan(5000000);

    // Education loan alternative costs >₹50L in interest alone!
    expect(report.educationLoanAlternativeCostInr.interestPaidAt11Pct).toBeGreaterThan(5000000);
  });

  it("calculates domestic Indian college inflation (10%) over 5 years", () => {
    const report = calculateEducationCorpus({
      currentTuitionCostInr: 1500000,
      yearsUntilAdmission: 5,
      destination: "domestic_india",
    });

    expect(report.destination).toBe("domestic_india");
    expect(report.futureRequiredCorpusInr).toBeGreaterThan(2400000);
    expect(report.monthlySipRequiredInr).toBeGreaterThan(25000);
  });
});
