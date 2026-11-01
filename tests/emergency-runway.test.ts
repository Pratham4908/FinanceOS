import {
  computeEmergencyRunwayReport,
  EmergencyRunwayReport,
} from "../lib/emergencyRunway";

describe("Feature 31: Emergency Fund Runway Depth Meter & Stress-Test Matrix", () => {
  it("rates runway as Fortress when liquid cash covers 6+ months of expenses", () => {
    const report: EmergencyRunwayReport = computeEmergencyRunwayReport({
      liquidCash: 300000,
      essentialMonthlyExpenses: 30000,
      discretionaryExpenses: 10000, // Total 40k burn -> 7.5 months
    });

    expect(report.baselineRunwayMonths).toBe(7.5);
    expect(report.tier).toBe("Fortress");
    expect(report.tierColor).toBe("#10B981");
    expect(report.scenarios.length).toBe(3);
  });

  it("calculates job loss survival scenario without discretionary burn", () => {
    const report = computeEmergencyRunwayReport({
      liquidCash: 120000,
      essentialMonthlyExpenses: 20000,
      discretionaryExpenses: 10000,
    });

    const jobLoss = report.scenarios.find((s) => s.scenarioId === "job_loss");
    expect(jobLoss).toBeDefined();
    // 120k / 20k = 6.0 months
    expect(jobLoss?.runwayMonths).toBe(6);
    expect(jobLoss?.status).toBe("Fortress");
  });

  it("handles medical emergency subtraction shock correctly", () => {
    const report = computeEmergencyRunwayReport({
      liquidCash: 150000,
      essentialMonthlyExpenses: 25000,
      discretionaryExpenses: 0,
    });

    const medScenario = report.scenarios.find((s) => s.scenarioId === "medical_emergency");
    expect(medScenario).toBeDefined();
    // 150k - 100k = 50k cash remaining / 25k burn = 2.0 months
    expect(medScenario?.simulatedCash).toBe(50000);
    expect(medScenario?.runwayMonths).toBe(2);
    expect(medScenario?.status).toBe("Vulnerable");
  });
});

