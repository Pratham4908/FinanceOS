import {
  calculateSingleRoundUp,
  calculateCompoundGrowth,
  computeRoundUpVault,
} from "../lib/roundUpVault";

describe("Feature 28: Micro-Investing Round-Up Vault", () => {
  it("calculates single round-up accurately for different tiers", () => {
    // ₹84 rounded to nearest ₹10 -> remainder 4 -> spare 6
    expect(calculateSingleRoundUp(84, 10)).toBe(6);

    // ₹84 rounded to nearest ₹50 -> remainder 34 -> spare 16
    expect(calculateSingleRoundUp(84, 50)).toBe(16);

    // ₹84 rounded to nearest ₹100 -> remainder 84 -> spare 16
    expect(calculateSingleRoundUp(84, 100)).toBe(16);

    // Exact multiple has 0 spare change
    expect(calculateSingleRoundUp(100, 50)).toBe(0);
    expect(calculateSingleRoundUp(0, 50)).toBe(0);
  });

  it("calculates compound future value accurately at 12% p.a.", () => {
    const fv5 = calculateCompoundGrowth(1000, 0.12, 5);
    // 5 years at 12% p.a. monthly annuity of 1,000 gives ≈ 82,486
    expect(fv5).toBeGreaterThan(80000);
    expect(fv5).toBeLessThan(85000);

    const fv10 = calculateCompoundGrowth(1000, 0.12, 10);
    // 10 years at 12% p.a. monthly annuity gives ≈ 232,339
    expect(fv10).toBeGreaterThan(225000);
    expect(fv10).toBeLessThan(240000);
  });

  it("computes vault summary across transaction dataset", () => {
    const mockTxs = [
      { id: "1", amount: 284, type: "expense", date: "2026-10-31" },
      { id: "2", amount: 412, type: "expense", date: "2026-10-30" },
      { id: "3", amount: 5000, type: "income", date: "2026-10-29" }, // income ignored
    ];

    const result = computeRoundUpVault(mockTxs, 50);
    expect(result.tier).toBe(50);
    expect(result.totalTransactionsCount).toBe(2);
    expect(result.accumulatedSpareChange).toBeGreaterThan(0);
    expect(result.projected5YearGrowth).toBeGreaterThan(0);
    expect(result.recentRoundUps.length).toBe(2);
  });
});

