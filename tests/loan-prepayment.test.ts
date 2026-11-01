import { calculateLoanPrepayment } from "../lib/loanPrepayment";

describe("Feature 48: Loan Amortization Schedule & Prepayment Accelerator", () => {
  it("calculates standard 20-year 40L home loan EMI and verifies interest savings from extra 5k/mo", () => {
    const loan = {
      principal: 4000000, // 40 Lakhs
      annualInterestRatePct: 8.5, // 8.5% p.a.
      tenureYears: 20, // 240 months
      monthlyPrepayment: 5000, // Extra ₹5,000/mo
      annualExtraEmiCount: 0,
    };

    const result = calculateLoanPrepayment(loan);

    // Standard EMI on 40L @ 8.5% for 20y should be ~₹34,713/mo
    expect(result.standardEmi).toBeGreaterThan(34000);
    expect(result.standardEmi).toBeLessThan(36000);

    // Total standard interest is ~₹43.3 Lakhs (more than the principal itself!)
    expect(result.totalStandardInterest).toBeGreaterThan(4000000);

    // Prepaying ₹5,000/mo saves over ₹10 Lakhs in interest!
    expect(result.totalInterestSaved).toBeGreaterThan(1000000);
    // Shortens tenure by ~4 to 6 years
    expect(result.tenureSavedYears).toBeGreaterThan(4);
    expect(result.interestSavedPct).toBeGreaterThan(20);
  });

  it("verifies 1 extra EMI per year rule saves significant interest", () => {
    const loan = {
      principal: 3000000,
      annualInterestRatePct: 9.0,
      tenureYears: 15,
      monthlyPrepayment: 0,
      annualExtraEmiCount: 1, // 1 extra EMI per year
    };

    const result = calculateLoanPrepayment(loan);
    expect(result.totalInterestSaved).toBeGreaterThan(300000);
    expect(result.tenureSavedMonths).toBeGreaterThan(18);
  });
});

