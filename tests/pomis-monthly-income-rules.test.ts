import {
  calculatePomisMonthlyIncome,
  POMIS_SINGLE_CAP,
  POMIS_JOINT_CAP,
  POMIS_CURRENT_ANNUAL_INTEREST_RATE,
} from "../lib/pomisMonthlyIncomeRules";

describe("Feature 288: Post Office Monthly Income Scheme (POMIS) Rules", () => {
  it("should calculate exact monthly payout for maximum joint account ₹15 Lakhs", () => {
    const res = calculatePomisMonthlyIncome({
      depositAmount: 1500000,
      accountType: "JOINT",
      numberOfJointHolders: 2,
      holdingMonthsElapsed: 60,
    });

    expect(res.isDepositValid).toBe(true);
    expect(res.approvedDeposit).toBe(1500000);
    // 15,00,000 * 7.4% = 1,11,000 / 12 = 9,250
    expect(res.monthlyInterestPayout).toBe(9250);
    expect(res.perHolderMonthlyPayout).toBe(4625);
    expect(res.prematureExitStatus.canWithdraw).toBe(true);
    expect(res.prematureExitStatus.penaltyPercent).toBe(0);
    expect(res.prematureExitStatus.netPrincipalReturned).toBe(1500000);
  });

  it("should flag excess deposit above single account cap of ₹9 Lakhs", () => {
    const res = calculatePomisMonthlyIncome({
      depositAmount: 1200000,
      accountType: "SINGLE",
      holdingMonthsElapsed: 24,
    });

    expect(res.isDepositValid).toBe(false);
    expect(res.maximumAllowedDeposit).toBe(POMIS_SINGLE_CAP);
    expect(res.excessDeposit).toBe(300000);
    expect(res.approvedDeposit).toBe(POMIS_SINGLE_CAP);
  });

  it("should apply 2% penalty between 1 and 3 years of holding", () => {
    const res = calculatePomisMonthlyIncome({
      depositAmount: 900000,
      accountType: "SINGLE",
      holdingMonthsElapsed: 18,
    });

    expect(res.prematureExitStatus.canWithdraw).toBe(true);
    expect(res.prematureExitStatus.penaltyPercent).toBe(2);
    expect(res.prematureExitStatus.penaltyAmount).toBe(18000); // 2% of 900,000
    expect(res.prematureExitStatus.netPrincipalReturned).toBe(882000);
  });

  it("should apply 1% penalty between 3 and 5 years of holding", () => {
    const res = calculatePomisMonthlyIncome({
      depositAmount: 900000,
      accountType: "SINGLE",
      holdingMonthsElapsed: 42,
    });

    expect(res.prematureExitStatus.canWithdraw).toBe(true);
    expect(res.prematureExitStatus.penaltyPercent).toBe(1);
    expect(res.prematureExitStatus.penaltyAmount).toBe(9000); // 1% of 900,000
    expect(res.prematureExitStatus.netPrincipalReturned).toBe(891000);
  });

  it("should prohibit exit within 1st year (under 12 months)", () => {
    const res = calculatePomisMonthlyIncome({
      depositAmount: 500000,
      accountType: "SINGLE",
      holdingMonthsElapsed: 6,
    });

    expect(res.prematureExitStatus.canWithdraw).toBe(false);
    expect(res.prematureExitStatus.ruleExplanation).toContain("strictly prohibited");
  });
});

