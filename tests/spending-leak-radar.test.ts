import {
  runSpendingLeakScan,
  resolveSpendingLeak,
  INITIAL_SPENDING_LEAKS,
  SpendingLeakItem,
} from "../lib/spendingLeakRadar";

describe("Feature 24: Spending Leak Radar & Stealth Deduction Scanner", () => {
  it("computes total monthly leakage and annual potential savings", () => {
    const scan = runSpendingLeakScan();
    expect(scan.totalMonthlyDrain).toBeGreaterThan(0);
    expect(scan.annualPotentialSavings).toBe(scan.totalMonthlyDrain * 12);
    expect(scan.leaks.length).toBe(INITIAL_SPENDING_LEAKS.length);
  });

  it("resolves a leak and recalculates total drain correctly", () => {
    const leakToResolve = INITIAL_SPENDING_LEAKS[0];
    const updatedLeaks = resolveSpendingLeak(INITIAL_SPENDING_LEAKS, leakToResolve.id);

    const resolvedItem = updatedLeaks.find((l) => l.id === leakToResolve.id);
    expect(resolvedItem?.isResolved).toBe(true);

    const newScan = runSpendingLeakScan(updatedLeaks);
    expect(newScan.totalMonthlyDrain).toBe(
      runSpendingLeakScan().totalMonthlyDrain - leakToResolve.monthlyImpact
    );
  });

  it("handles case when all leaks are plugged", () => {
    const allPlugged: SpendingLeakItem[] = INITIAL_SPENDING_LEAKS.map((l) => ({
      ...l,
      isResolved: true,
    }));

    const scan = runSpendingLeakScan(allPlugged);
    expect(scan.totalMonthlyDrain).toBe(0);
    expect(scan.annualPotentialSavings).toBe(0);
  });
});

