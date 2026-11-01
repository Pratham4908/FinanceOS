import { generateFdLadder } from "../lib/fdLaddering";

describe("Feature 50: Fixed Deposit (FD) Laddering & Reinvestment Maturity Engine", () => {
  it("splits a 5 Lakh lump-sum into 4 rungs with quarterly compounding", () => {
    const report = generateFdLadder(500000, false);

    expect(report.rungs.length).toBe(4);
    expect(report.rungs[0].principal).toBe(125000); // 1.25L each
    expect(report.totalPrincipal).toBe(500000);
    expect(report.blendedApyPct).toBeGreaterThan(7.0);
    expect(report.totalInterestEarned).toBeGreaterThan(60000);
    expect(report.rungs[0].tenureMonths).toBe(6);
    expect(report.rungs[3].tenureMonths).toBe(36);
  });

  it("applies 0.5% senior citizen bonus correctly across all rungs", () => {
    const regular = generateFdLadder(400000, false);
    const senior = generateFdLadder(400000, true);

    expect(senior.blendedApyPct).toBeCloseTo(regular.blendedApyPct + 0.5, 1);
    expect(senior.totalInterestEarned).toBeGreaterThan(regular.totalInterestEarned);
  });
});

