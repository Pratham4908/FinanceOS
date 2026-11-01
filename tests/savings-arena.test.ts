import {
  calculateGoalProgress,
  boostGoalContribution,
  INITIAL_SAVINGS_GOALS,
  SavingsGoalArenaItem,
} from "../lib/savingsArena";

describe("Feature 23: Social Savings Goal Arena", () => {
  it("calculates progress percentage, remaining balance, and days remaining", () => {
    const goal: SavingsGoalArenaItem = {
      id: "test-goal",
      title: "Paris Trip",
      category: "travel",
      targetAmount: 100000,
      currentAmount: 40000,
      deadlineDate: "2027-01-01",
      icon: "airplane",
      accentColor: "#EC4899",
      cheerCount: 5,
      contributors: [
        { id: "c1", name: "User", avatarColor: "#10B981", contributedAmount: 40000, streakDays: 5, isOwner: true },
      ],
      milestones: [
        { percent: 25, unlocked: true, rewardBadge: "Quarter" },
        { percent: 50, unlocked: false, rewardBadge: "Half" },
        { percent: 75, unlocked: false, rewardBadge: "Three Quarters" },
        { percent: 100, unlocked: false, rewardBadge: "Complete" },
      ],
    };

    const progress = calculateGoalProgress(goal);
    expect(progress.percent).toBe(40);
    expect(progress.formattedPercent).toBe("40%");
    expect(progress.remainingAmount).toBe(60000);
    expect(progress.daysRemaining).toBeGreaterThan(0);
  });

  it("handles boost contribution and unlocks milestones dynamically", () => {
    const baseGoal = INITIAL_SAVINGS_GOALS[0];
    const initialAmount = baseGoal.currentAmount;
    const initialCheer = baseGoal.cheerCount;

    const boosted = boostGoalContribution(baseGoal, 10000);
    expect(boosted.currentAmount).toBe(initialAmount + 10000);
    expect(boosted.cheerCount).toBe(initialCheer + 1);

    const owner = boosted.contributors.find((c) => c.isOwner);
    expect(owner?.contributedAmount).toBeGreaterThan(0);
    expect(owner?.streakDays).toBeGreaterThan(0);
  });

  it("caps goal at target amount when large boost is applied", () => {
    const goal = INITIAL_SAVINGS_GOALS[2]; // MacBook target 240,000
    const boosted = boostGoalContribution(goal, 1000000);
    expect(boosted.currentAmount).toBe(goal.targetAmount);

    const progress = calculateGoalProgress(boosted);
    expect(progress.percent).toBe(100);
    expect(progress.remainingAmount).toBe(0);

    // All milestones should be unlocked
    boosted.milestones.forEach((m) => {
      expect(m.unlocked).toBe(true);
    });
  });
});

