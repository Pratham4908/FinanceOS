import { calculateFireMetrics, formatFireCurrency } from "../lib/fireCalculator";

describe("Feature 38: Net Worth Velocity & Retirement FIRE Calculator", () => {
  it("calculates standard, lean, fat, and coast fire targets accurately", () => {
    const profile = {
      currentAge: 25,
      currentNetWorth: 500000, // 5 Lakhs
      monthlyExpense: 40000, // 40k/mo -> 4.8L/yr
      monthlyInvestment: 25000, // 25k/mo SIP
      expectedAnnualReturnPct: 12, // 12% p.a.
      expectedInflationPct: 6, // 6% inflation -> ~5.7% real return
      safeWithdrawalRatePct: 4, // 25x
    };

    const metrics = calculateFireMetrics(profile);

    // 4.8L * 25 = 1.2 Crore
    expect(metrics.annualExpense).toBe(480000);
    expect(metrics.standardFireTarget).toBe(12000000);
    // Lean FIRE = 75% of 1.2 Cr = 90 Lakhs
    expect(metrics.leanFireTarget).toBe(9000000);
    // Coast FIRE should be substantially lower than standard FIRE at age 25 with 35 years of compound growth
    expect(metrics.coastFireTarget).toBeLessThan(metrics.standardFireTarget);
    expect(metrics.yearsToFire).toBeGreaterThan(0);
    expect(metrics.targetFireAge).toBe(25 + metrics.yearsToFire);
  });

  it("handles user who already achieved FIRE", () => {
    const achievedProfile = {
      currentAge: 38,
      currentNetWorth: 20000000, // 2 Cr
      monthlyExpense: 50000, // 6L/yr -> 1.5 Cr Standard target
      monthlyInvestment: 0,
      expectedAnnualReturnPct: 10,
      expectedInflationPct: 5,
      safeWithdrawalRatePct: 4,
    };

    const metrics = calculateFireMetrics(achievedProfile);
    expect(metrics.isFireAchieved).toBe(true);
    expect(metrics.yearsToFire).toBe(0);
    expect(metrics.currentProgressPct).toBe(100);
  });

  it("formats Indian currency denominations cleanly", () => {
    expect(formatFireCurrency(12500000)).toBe("₹1.25 Cr");
    expect(formatFireCurrency(450000)).toBe("₹4.5 L");
    expect(formatFireCurrency(75000)).toBe("₹75k");
  });
});

