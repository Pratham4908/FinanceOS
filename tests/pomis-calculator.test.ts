import { calculatePomis, MAX_POMIS_JOINT_LIMIT, MAX_POMIS_SINGLE_LIMIT } from "../lib/pomisCalculator";

describe("Feature 61: Post Office Monthly Income Scheme (POMIS) Cash Flow Engine", () => {
  it("calculates joint account ₹15 Lakhs deposit with ₹9,250 monthly sovereign cash flow", () => {
    const report = calculatePomis({
      depositAmount: 1500000,
      accountType: "joint",
    });

    expect(report.depositAmount).toBe(1500000);
    expect(report.annualInterestRatePct).toBe(7.4);
    // 15,00,000 * 7.4% = 1,11,000/yr => 9,250/mo
    expect(report.annualPayoutInr).toBe(111000);
    expect(report.monthlyPayoutInr).toBe(9250);
    expect(report.fiveYearTotalInterestPayoutInr).toBe(555000);
    expect(report.totalMaturityRealizedInr).toBe(2055000);
    expect(report.prematureWithdrawalRules.penaltyAmountYear1To3).toBe(30000); // 2%
    expect(report.prematureWithdrawalRules.penaltyAmountYear3To5).toBe(15000); // 1%
  });

  it("clamps single account deposits to ₹9 Lakh statutory cap", () => {
    const report = calculatePomis({
      depositAmount: 1200000,
      accountType: "single",
    });

    expect(report.depositAmount).toBe(MAX_POMIS_SINGLE_LIMIT);
    expect(report.monthlyPayoutInr).toBe(5550); // (9L * 7.4%) / 12
  });
});

