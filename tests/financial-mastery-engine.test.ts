import { evaluateFinancialMastery } from "../lib/financialMasteryEngine";

describe("101-Features Milestone Financial Freedom Mastery Engine", () => {
  it("evaluates healthy financial architecture as Sovereign Master", () => {
    const report = evaluateFinancialMastery({
      totalLiquidAssetsInr: 600000, // 10 months of 60k expenses
      totalMonthlyExpensesInr: 60000,
      monthlyIncomeInr: 150000,
      monthlySavingsInr: 65000, // 43% savings rate
      totalDebtInr: 300000,
      lifeInsuranceCoverInr: 20000000, // 2 Cr (> 10x)
      healthInsuranceCoverInr: 2500000, // 25L
      hasNpsOrRetirementPlan: true,
    });

    expect(report.totalFeaturesActiveCount).toBe(101);
    expect(report.emergencyRunwayMonths).toBe(10);
    expect(report.runwayStatus).toBe("Bulletproof");
    expect(report.savingsRatePct).toBeGreaterThan(40);
    expect(report.overallFreedomScore).toBeGreaterThan(85);
    expect(report.masteryTier).toBe("Sovereign Master");
  });
});

