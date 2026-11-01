export interface StorySlide {
  id: string;
  tag: string;
  headline: string;
  metric: string;
  metricLabel: string;
  highlight: string;
  accentColor: string;
  emoji: string;
  badge?: string;
}

export interface WeeklyWrapData {
  weekLabel: string;
  totalSpent: number;
  spentDiffPercent: number; // e.g. -14 (means saved 14%)
  topCategory: string;
  topCategoryAmount: number;
  zeroSpendDays: number;
  xpEarned: number;
  disciplineGrade: string;
  slides: StorySlide[];
}

export function generateWeeklyWrap(params?: {
  totalSpent?: number;
  spentDiffPercent?: number;
  topCategory?: string;
  topCategoryAmount?: number;
  zeroSpendDays?: number;
  xpEarned?: number;
}): WeeklyWrapData {
  const totalSpent = params?.totalSpent ?? 12450;
  const spentDiffPercent = params?.spentDiffPercent ?? -14;
  const topCategory = params?.topCategory ?? "Food & Dining";
  const topCategoryAmount = params?.topCategoryAmount ?? 4850;
  const zeroSpendDays = params?.zeroSpendDays ?? 2;
  const xpEarned = params?.xpEarned ?? 320;
  const disciplineGrade = spentDiffPercent <= 0 ? "A+" : "B";

  const slides: StorySlide[] = [
    {
      id: "slide-1",
      tag: "WEEKLY PULSE",
      headline: spentDiffPercent <= 0 ? "Spending is in Full Control" : "Higher Outflow This Week",
      metric: `₹${totalSpent.toLocaleString("en-IN")}`,
      metricLabel: "Total spent over the past 7 days",
      highlight:
        spentDiffPercent <= 0
          ? `Down ${Math.abs(spentDiffPercent)}% compared to last week! Superb discipline.`
          : `Up ${spentDiffPercent}% compared to last week. Let's reset next week!`,
      accentColor: spentDiffPercent <= 0 ? "#10B981" : "#F59E0B",
      emoji: spentDiffPercent <= 0 ? "📉" : "📊",
      badge: spentDiffPercent <= 0 ? "LEAK DEFENDER" : "WATCH LIST",
    },
    {
      id: "slide-2",
      tag: "TOP CATEGORY",
      headline: `Where Did Most Cash Flow?`,
      metric: `₹${topCategoryAmount.toLocaleString("en-IN")}`,
      metricLabel: `${topCategory} took 39% of weekly expenses`,
      highlight: `You made 6 transactions in ${topCategory}. Your average meal was ₹808.`,
      accentColor: "#3B82F6",
      emoji: "🍱",
      badge: "PRIMARY OUTFLOW",
    },
    {
      id: "slide-3",
      tag: "DISCIPLINE VICTORIES",
      headline: "Zero-Leak Milestone",
      metric: `${zeroSpendDays} Days`,
      metricLabel: "100% Zero-Spend Days achieved",
      highlight: "On Tuesday & Thursday, you didn't swipe a single rupee! High-impact willpower.",
      accentColor: "#8B5CF6",
      emoji: "🛡️",
      badge: "STEALTH SAVER",
    },
    {
      id: "slide-4",
      tag: "LEVEL UP & REWARD",
      headline: `Weekly Grade: ${disciplineGrade}`,
      metric: `+${xpEarned} XP`,
      metricLabel: "Earned towards Sovereign Strategist rank",
      highlight: "Keep this momentum into next week to unlock the Century Streak Wheel jackpot!",
      accentColor: "#F59E0B",
      emoji: "🏆",
      badge: "RANK ADVANCING",
    },
  ];

  return {
    weekLabel: "Week 44 Recap",
    totalSpent,
    spentDiffPercent,
    topCategory,
    topCategoryAmount,
    zeroSpendDays,
    xpEarned,
    disciplineGrade,
    slides,
  };
}

