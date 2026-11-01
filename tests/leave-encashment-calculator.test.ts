import { calculateLeaveEncashment, STATUTORY_LEAVE_ENCASHMENT_CAP } from "../lib/leaveEncashmentCalculator";

describe("Feature 79: Leave Encashment Tax Exemption Maximizer (Section 10(10AA))", () => {
  it("calculates 100% tax exemption for private sector employee under ₹25 Lakh cap", () => {
    const report = calculateLeaveEncashment({
      monthlyBasicPlusDa: 90000,
      completedYearsOfService: 15,
      accumulatedLeaveDaysBalance: 180,
      totalEncashmentReceivedInr: 540000, // 180 days * 3000/day = 5,40,000
      isGovernmentEmployee: false,
    });

    expect(report.isGovernmentEmployee).toBe(false);
    expect(report.statutoryLimitInr).toBe(STATUTORY_LEAVE_ENCASHMENT_CAP); // ₹25,00,000
    expect(report.exemptLeaveEncashmentInr).toBe(540000);
    expect(report.taxableLeaveEncashmentInr).toBe(0);
    expect(report.taxSavedInr).toBeGreaterThan(160000);
  });

  it("handles government employees with 100% statutory exemption", () => {
    const report = calculateLeaveEncashment({
      monthlyBasicPlusDa: 120000,
      completedYearsOfService: 25,
      accumulatedLeaveDaysBalance: 300,
      totalEncashmentReceivedInr: 1200000,
      isGovernmentEmployee: true,
    });

    expect(report.isGovernmentEmployee).toBe(true);
    expect(report.exemptLeaveEncashmentInr).toBe(1200000);
    expect(report.taxableLeaveEncashmentInr).toBe(0);
  });
});

