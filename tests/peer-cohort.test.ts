import { calculatePeerBenchmark } from "../lib/peerCohort";

describe("Feature 40: Peer Financial Benchmark & Anonymized Cohort Comparison", () => {
  it("calculates high percentile rank for aggressive saver", () => {
    const highSaverProfile = {
      monthlyIncome: 100000,
      monthlyExpense: 40000, // 60% savings rate
      liquidCash: 300000, // 7.5 months runway
      investmentValue: 1500000, // 1.25x annual income
      totalDebt: 0,
    };

    const benchmark = calculatePeerBenchmark(highSaverProfile);

    expect(benchmark.overallPercentile).toBeGreaterThanOrEqual(80);
    expect(benchmark.rankBadge).toContain("Elite");
    expect(benchmark.metrics[0].status).toBe("ahead");
    expect(benchmark.metrics[0].userValue).toBe(60); // 60%
    expect(benchmark.metrics[1].status).toBe("ahead");
  });

  it("handles modest profile and assigns foundation stage status", () => {
    const modestProfile = {
      monthlyIncome: 30000,
      monthlyExpense: 28000, // ~7% savings rate
      liquidCash: 10000, // ~0.3 month runway
      investmentValue: 5000,
      totalDebt: 25000,
    };

    const benchmark = calculatePeerBenchmark(modestProfile);

    expect(benchmark.overallPercentile).toBeLessThan(40);
    expect(benchmark.rankBadge).toBe("Foundation Stage");
    expect(benchmark.metrics[0].status).toBe("behind");
  });
});

