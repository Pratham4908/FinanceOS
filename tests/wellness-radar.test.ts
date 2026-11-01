import {
  computeWellnessBreakdown,
  WellnessEvaluation,
  WellnessPillar,
} from "../lib/wellnessScore";

describe("Feature 22: Financial Wellness Score Breakdown & Radar Analysis", () => {
  it("computes overall score and grade for healthy financial profile", () => {
    const result: WellnessEvaluation = computeWellnessBreakdown({
      monthlyIncome: 100000,
      monthlySavings: 35000, // 35% savings rate
      totalDebt: 0,
      liquidCash: 300000,
      monthlyExpenses: 40000,
      isOverBudget: false,
      investmentTotal: 150000,
    });

    expect(result.overallScore).toBeGreaterThanOrEqual(80);
    expect(["A+", "A"]).toContain(result.grade);
    expect(result.pillars.length).toBe(5);
    expect(result.radarPoints.length).toBe(5);
  });

  it("handles distressed financial profile correctly", () => {
    const result: WellnessEvaluation = computeWellnessBreakdown({
      monthlyIncome: 40000,
      monthlySavings: 1000,
      totalDebt: 300000, // high debt
      liquidCash: 5000,
      monthlyExpenses: 45000,
      isOverBudget: true,
      investmentTotal: 0,
    });

    expect(result.overallScore).toBeLessThan(65);
    expect(["B", "C"]).toContain(result.grade);

    const debtPillar = result.pillars.find((p) => p.id === "debt");
    expect(debtPillar).toBeDefined();
    expect(debtPillar?.status).toBe("Needs Attention");

    const budgetPillar = result.pillars.find((p) => p.id === "spending");
    expect(budgetPillar).toBeDefined();
    expect(budgetPillar?.score).toBe(52);
  });

  it("produces valid 5-point radar polygon coordinates", () => {
    const result = computeWellnessBreakdown({
      monthlyIncome: 80000,
      monthlySavings: 20000,
      totalDebt: 10000,
      liquidCash: 100000,
      monthlyExpenses: 30000,
      isOverBudget: false,
      investmentTotal: 50000,
    });

    expect(result.radarPoints.length).toBe(5);
    result.radarPoints.forEach((pt) => {
      expect(pt.x).toBeGreaterThan(0);
      expect(pt.y).toBeGreaterThan(0);
      expect(pt.score).toBeGreaterThanOrEqual(0);
      expect(pt.score).toBeLessThanOrEqual(100);
      expect(typeof pt.label).toBe("string");
    });
  });

  it("assigns appropriate color, status, and coaching tip to each pillar", () => {
    const result = computeWellnessBreakdown({
      monthlyIncome: 75000,
      monthlySavings: 22000,
      totalDebt: 0,
      liquidCash: 180000,
      monthlyExpenses: 35000,
      isOverBudget: false,
      investmentTotal: 80000,
    });

    const expectedPillars: Array<WellnessPillar["id"]> = [
      "savings",
      "debt",
      "emergency",
      "spending",
      "investments",
    ];

    result.pillars.forEach((p) => {
      expect(expectedPillars).toContain(p.id);
      expect(p.color).toMatch(/^#[0-9A-Fa-f]{6}$/);
      expect(p.tip.length).toBeGreaterThan(10);
      expect(["Excellent", "Good", "Needs Attention", "Critical"]).toContain(p.status);
    });
  });
});

