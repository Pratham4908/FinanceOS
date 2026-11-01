import { calculateOverdraftVsBreakFd } from "../lib/overdraftArbitrage";

describe("Feature 65: Overdraft (OD) Against Fixed Deposit Arbitrage Engine", () => {
  it("proves taking ₹2 Lakhs OD for 45 days against ₹10 Lakhs FD saves thousands vs breaking FD", () => {
    const report = calculateOverdraftVsBreakFd({
      collateralFdValueInr: 1000000,
      collateralFdRatePct: 7.1,
      borrowAmountNeededInr: 200000,
      durationDays: 45,
    });

    expect(report.maxOverdraftSanctionLimitInr).toBe(900000); // 90%
    expect(report.odInterestRatePct).toBe(8.1); // 7.1% + 1%

    // OD Gross Interest for 45 days on 2L = (200000 * 8.1% * 45) / 365 = ~1,997
    expect(report.odGrossInterestPaidInr).toBeLessThan(2100);
    expect(report.netOverdraftEffectiveCostInr).toBeLessThan(300); // net 1% spread is just ~₹247!

    // Breaking FD loses 1% penalty on entire 10L = ₹10,000!
    expect(report.breakFdCostInr.interestPenaltyLostOnFullDeposit).toBe(10000);

    // Arbitrage savings ~₹9,753!
    expect(report.netArbitrageSavingsInr).toBeGreaterThan(9500);
    expect(report.recommendedAction).toContain("DO NOT BREAK FD");
  });

  it("clamps borrowing amount to 90% sanction limit", () => {
    const report = calculateOverdraftVsBreakFd({
      collateralFdValueInr: 100000,
      collateralFdRatePct: 7.0,
      borrowAmountNeededInr: 95000, // over 90%
      durationDays: 30,
    });

    expect(report.borrowAmountInr).toBe(90000);
  });
});

