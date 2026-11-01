import { evaluateForm15Eligibility } from "../lib/form15Sentinel";

describe("Feature 82: Form 15G / 15H TDS Non-Deduction Eligibility Sentinel", () => {
  it("qualifies 65-year old retiree with ₹75,000 FD interest for Form 15H saving ₹7,500 TDS", () => {
    const report = evaluateForm15Eligibility({
      age: 65,
      totalAnnualFixedDepositInterestInr: 75000,
      totalOtherIncomeInr: 300000,
    });

    expect(report.isSeniorCitizen).toBe(true);
    expect(report.applicableForm).toBe("Form 15H");
    expect(report.isEligibleForZeroTds).toBe(true);
    expect(report.potentialTdsDeductedByBanksInr).toBe(7500); // 10% of 75k
    expect(report.submissionDeadline).toContain("30th April");
    expect(report.recommendation).toContain("Form 15H");
  });

  it("qualifies young student/freelancer with low total income for Form 15G", () => {
    const report = evaluateForm15Eligibility({
      age: 24,
      totalAnnualFixedDepositInterestInr: 50000,
      totalOtherIncomeInr: 200000,
    });

    expect(report.isSeniorCitizen).toBe(false);
    expect(report.applicableForm).toBe("Form 15G");
    expect(report.isEligibleForZeroTds).toBe(true);
    expect(report.potentialTdsDeductedByBanksInr).toBe(5000);
  });

  it("disqualifies high-income earner from Form 15 submission", () => {
    const report = evaluateForm15Eligibility({
      age: 35,
      totalAnnualFixedDepositInterestInr: 120000,
      totalOtherIncomeInr: 1800000,
    });

    expect(report.isEligibleForZeroTds).toBe(false);
    expect(report.applicableForm).toContain("Not Eligible");
  });
});

