import {
  calculatePayoffSimulation,
  SAMPLE_DEBTS,
  DebtItem,
} from "../lib/debtStrategy";

describe("Feature 34: Interactive Debt Snowball vs. Avalanche Payoff Visualizer", () => {
  it("simulates debt avalanche payoff targeting highest APR debts first", () => {
    const avalanche = calculatePayoffSimulation(SAMPLE_DEBTS, "avalanche", 4000);

    expect(avalanche.totalMonths).toBeGreaterThan(0);
    expect(avalanche.totalMonths).toBeLessThan(120);
    expect(avalanche.debtFreeDate.length).toBeGreaterThan(3);
    expect(avalanche.interestSavedComparedToMinimums).toBeGreaterThan(0);
  });

  it("simulates debt snowball payoff targeting lowest balances first", () => {
    const snowball = calculatePayoffSimulation(SAMPLE_DEBTS, "snowball", 4000);

    expect(snowball.strategy).toBe("snowball");
    expect(snowball.totalMonths).toBeGreaterThan(0);
    expect(snowball.monthsSaved).toBeGreaterThan(0);
  });

  it("handles debt-free profile gracefully", () => {
    const zeroDebts: DebtItem[] = [];
    const result = calculatePayoffSimulation(zeroDebts);

    expect(result.totalMonths).toBe(0);
    expect(result.debtFreeDate).toBe("Debt-Free!");
  });
});

