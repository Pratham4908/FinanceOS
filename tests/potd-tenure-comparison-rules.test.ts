import {
  calculatePotdComparison,
  POTD_RATES,
} from "../lib/potdTenureComparisonRules";

describe("Feature 311: Post Office Time Deposit (POTD) 1, 2, 3 vs 5-Year Tenure Rules", () => {
  it("should qualify ONLY 5-Year POTD for Section 80C deduction", () => {
    const potd5 = calculatePotdComparison({
      depositAmount: 150000,
      tenureYears: 5,
      monthsElapsedBeforeExit: 60,
    });
    expect(potd5.isEligibleForSection80C).toBe(true);
    expect(potd5.annualInterestRatePercent).toBe(7.5);
    expect(potd5.statutoryAdvisory.some((a) => a.includes("Section 80C Benefit"))).toBe(true);

    const potd3 = calculatePotdComparison({
      depositAmount: 150000,
      tenureYears: 3,
      monthsElapsedBeforeExit: 36,
    });
    expect(potd3.isEligibleForSection80C).toBe(false);
    expect(potd3.annualInterestRatePercent).toBe(7.1);
    expect(potd3.statutoryAdvisory.some((a) => a.includes("does NOT qualify for Section 80C"))).toBe(true);
  });

  it("should calculate quarterly compounding maturity value for 1-year deposit", () => {
    const res = calculatePotdComparison({
      depositAmount: 100000,
      tenureYears: 1,
      monthsElapsedBeforeExit: 12,
    });

    expect(res.annualInterestRatePercent).toBe(6.9);
    // 100000 * (1 + 6.9/400)^4 = 100000 * (1.01725)^4 = ~107,080
    expect(res.totalMaturityPayout).toBeGreaterThan(107000);
    expect(res.effectiveAnnualYieldPercent).toBeGreaterThan(7.0);
  });

  it("should prohibit exit before 6 months", () => {
    const res = calculatePotdComparison({
      depositAmount: 50000,
      tenureYears: 2,
      monthsElapsedBeforeExit: 4,
    });

    expect(res.prematureWithdrawalStatus.canWithdraw).toBe(false);
    expect(res.prematureWithdrawalStatus.ruleDescription).toContain("strictly prohibited before 6 months");
  });
});

