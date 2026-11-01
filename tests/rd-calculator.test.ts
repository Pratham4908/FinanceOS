import { calculateRdMaturity } from "../lib/rdCalculator";

describe("Recurring Deposit (RD) Quarterly Compounding Calculator", () => {
  it("calculates 12-month RD at 7.0% interest", () => {
    const report = calculateRdMaturity({
      monthlyInstallmentInr: 10000,
      annualInterestRatePct: 7.0,
      tenureMonths: 12,
    });

    expect(report.totalDepositInr).toBe(120000);
    // 120,000 deposited, quarterly compounding yields approx ₹4,600 interest
    expect(report.totalInterestEarnedInr).toBeGreaterThan(4500);
    expect(report.totalInterestEarnedInr).toBeLessThan(4800);
    expect(report.isTdsApplicable).toBe(false); // under 40k
    expect(report.estimatedTdsInr).toBe(0);
  });

  it("applies Section 194A TDS on high interest 36-month deposit", () => {
    const report = calculateRdMaturity({
      monthlyInstallmentInr: 25000,
      annualInterestRatePct: 7.5,
      tenureMonths: 36,
      isSeniorCitizen: false,
    });

    expect(report.totalDepositInr).toBe(900000);
    // Interest on 9L over 3 years is > 1 Lakh
    expect(report.totalInterestEarnedInr).toBeGreaterThan(40000);
    expect(report.isTdsApplicable).toBe(true);
    expect(report.estimatedTdsInr).toBe(Math.round(report.totalInterestEarnedInr * 0.1));
  });
});

