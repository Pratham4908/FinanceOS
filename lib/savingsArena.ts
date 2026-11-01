export interface GoalContributor {
  id: string;
  name: string;
  avatarColor: string;
  contributedAmount: number;
  streakDays: number;
  isOwner?: boolean;
}

export interface SavingsMilestone {
  percent: number;
  unlocked: boolean;
  rewardBadge: string;
}

export interface SavingsGoalArenaItem {
  id: string;
  title: string;
  category: "travel" | "gadget" | "emergency" | "wealth" | "custom";
  targetAmount: number;
  currentAmount: number;
  deadlineDate: string;
  icon: string;
  accentColor: string;
  contributors: GoalContributor[];
  milestones: SavingsMilestone[];
  cheerCount: number;
}

export const INITIAL_SAVINGS_GOALS: SavingsGoalArenaItem[] = [
  {
    id: "goal-1",
    title: "Emergency Fortress",
    category: "emergency",
    targetAmount: 200000,
    currentAmount: 145000,
    deadlineDate: "2026-12-31",
    icon: "shield-checkmark",
    accentColor: "#10B981",
    cheerCount: 24,
    contributors: [
      { id: "c1", name: "Alex (You)", avatarColor: "#10B981", contributedAmount: 115000, streakDays: 14, isOwner: true },
      { id: "c2", name: "Priya", avatarColor: "#3B82F6", contributedAmount: 30000, streakDays: 8 },
    ],
    milestones: [
      { percent: 25, unlocked: true, rewardBadge: "First Buffer" },
      { percent: 50, unlocked: true, rewardBadge: "Halfway Safe" },
      { percent: 75, unlocked: false, rewardBadge: "Fortress Sentinel" },
      { percent: 100, unlocked: false, rewardBadge: "Citadel Master" },
    ],
  },
  {
    id: "goal-2",
    title: "Japan Cherry Blossom 2027",
    category: "travel",
    targetAmount: 150000,
    currentAmount: 85000,
    deadlineDate: "2027-03-25",
    icon: "airplane",
    accentColor: "#EC4899",
    cheerCount: 42,
    contributors: [
      { id: "c1", name: "Alex (You)", avatarColor: "#10B981", contributedAmount: 55000, streakDays: 21, isOwner: true },
      { id: "c3", name: "Rohan", avatarColor: "#F59E0B", contributedAmount: 30000, streakDays: 12 },
    ],
    milestones: [
      { percent: 25, unlocked: true, rewardBadge: "Flight Ticket Locked" },
      { percent: 50, unlocked: true, rewardBadge: "Shinkansen Pass" },
      { percent: 75, unlocked: false, rewardBadge: "Ryokan Explorer" },
      { percent: 100, unlocked: false, rewardBadge: "Tokyo Sovereign" },
    ],
  },
  {
    id: "goal-3",
    title: "MacBook Pro M4 Max",
    category: "gadget",
    targetAmount: 240000,
    currentAmount: 180000,
    deadlineDate: "2026-11-30",
    icon: "laptop",
    accentColor: "#8B5CF6",
    cheerCount: 19,
    contributors: [
      { id: "c1", name: "Alex (You)", avatarColor: "#10B981", contributedAmount: 180000, streakDays: 32, isOwner: true },
    ],
    milestones: [
      { percent: 25, unlocked: true, rewardBadge: "Base Spec" },
      { percent: 50, unlocked: true, rewardBadge: "Memory Upgrade" },
      { percent: 75, unlocked: true, rewardBadge: "M4 Max Tier" },
      { percent: 100, unlocked: false, rewardBadge: "Flagship Creator" },
    ],
  },
];

export function calculateGoalProgress(goal: SavingsGoalArenaItem): {
  percent: number;
  remainingAmount: number;
  daysRemaining: number;
  formattedPercent: string;
} {
  const percent = Math.min(100, Math.round((goal.currentAmount / goal.targetAmount) * 100));
  const remainingAmount = Math.max(0, goal.targetAmount - goal.currentAmount);

  const today = new Date();
  const deadline = new Date(goal.deadlineDate);
  const diffTime = deadline.getTime() - today.getTime();
  const daysRemaining = Math.max(0, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));

  return {
    percent,
    remainingAmount,
    daysRemaining,
    formattedPercent: `${percent}%`,
  };
}

export function boostGoalContribution(
  goal: SavingsGoalArenaItem,
  amount: number
): SavingsGoalArenaItem {
  const newCurrent = Math.min(goal.targetAmount, goal.currentAmount + amount);
  const newMilestones = goal.milestones.map((m) => {
    const isNowUnlocked = (newCurrent / goal.targetAmount) * 100 >= m.percent;
    return { ...m, unlocked: isNowUnlocked };
  });

  const updatedContributors = goal.contributors.map((c) => {
    if (c.isOwner) {
      return {
        ...c,
        contributedAmount: c.contributedAmount + amount,
        streakDays: c.streakDays + 1,
      };
    }
    return c;
  });

  return {
    ...goal,
    currentAmount: newCurrent,
    cheerCount: goal.cheerCount + 1,
    contributors: updatedContributors,
    milestones: newMilestones,
  };
}

