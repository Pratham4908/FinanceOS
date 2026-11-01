import { calculateSavingsOptimization, TRADITIONAL_BANK_RATE_PCT } from "../lib/savingsTierOptimizer";

describe("Feature 64: High-Yield Savings Bank Account Tiering & Interest Optimizer", () => {
  it("calculates progressive tiering on ₹15 Lakhs balance with huge arbitrage gain", () => {
    const report = calculateSavingsOptimization(1500000);

    expect(report.balanceInr).toBe(1500000);
    // Traditional bank @ 3%: 15L * 3% = 45,000
    expect(report.traditionalBankAnnualInterestInr).toBe(45000);

    // High yield:
    // 0-1L: 3,000
    // 1-5L (4L): 18,000
    // 5-10L (5L): 35,000
    // 10-15L (5L): 36,250
    // Total = 92,250
    expect(report.highYieldBankAnnualInterestInr).toBe(92250);
    expect(report.annualInterestArbitrageGainInr).toBe(47250); // More than 2x traditional bank!
    expect(report.effectiveBlendedApyPct).toBeGreaterThan(6.0);
    expect(report.section80ttaExemptionInr).toBe(10000);
    expect(report.taxableInterestInr).toBe(82250);
    expect(report.slabBreakdown).toHaveLength(4);
  });

  it("handles zero and small balances cleanly", () => {
    const report = calculateSavingsOptimization(50000);
    expect(report.balanceInr).toBe(50000);
    expect(report.traditionalBankAnnualInterestInr).toBe(1500);
    expect(report.highYieldBankAnnualInterestInr).toBe(1500);
    expect(report.section80ttaExemptionInr).toBe(1500);
    expect(report.taxableInterestInr).toBe(0);
  });
});

