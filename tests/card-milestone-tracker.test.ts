import { calculateCardMilestoneProgress } from "../lib/cardMilestoneTracker";

describe("Feature 81: Credit Card Annual Spend Milestones & Fee Waiver Sentinel", () => {
  it("detects striking distance on ₹2,70,000 spend against ₹3 Lakh fee waiver target", () => {
    const report = calculateCardMilestoneProgress({
      cardName: "HDFC Regalia Gold",
      annualFeeInr: 2500,
      feeWaiverThresholdInr: 300000,
      currentYearSpendInr: 270000,
      anniversaryCycleDaysRemaining: 30,
    });

    expect(report.progressPercentage).toBe(90.0);
    expect(report.isFeeWaiverAchieved).toBe(false);
    expect(report.remainingSpendForFeeWaiverInr).toBe(30000);
    expect(report.dailySpendNeededToHitWaiverInr).toBe(1000); // 30k / 30 days
    expect(report.statusVerdict).toBe("Within Striking Distance 🎯");
  });

  it("marks fee waiver achieved when spend crosses threshold", () => {
    const report = calculateCardMilestoneProgress({
      cardName: "Axis Atlas",
      annualFeeInr: 5000,
      feeWaiverThresholdInr: 400000,
      currentYearSpendInr: 420000,
      anniversaryCycleDaysRemaining: 60,
    });

    expect(report.isFeeWaiverAchieved).toBe(true);
    expect(report.remainingSpendForFeeWaiverInr).toBe(0);
    expect(report.dailySpendNeededToHitWaiverInr).toBe(0);
    expect(report.statusVerdict).toBe("Fee Waiver Achieved! 🏆");
  });
});

