import { parseLedgerDate } from "./finance";
import { Goal } from "./types";

export type GoalStatus =
  | "completed"
  | "on_track"
  | "at_risk"
  | "overdue";

export type GoalInsight = {
  percentage: number;
  remaining: number;
  daysRemaining: number | null;
  requiredMonthly: number | null;
  status: GoalStatus;
  statusLabel: string;
};

export function getGoalInsight(goal: Goal, now = new Date()): GoalInsight {
  const percentage =
    goal.target > 0
      ? Math.min(100, Math.max(0, (goal.current / goal.target) * 100))
      : 0;

  const remaining = Math.max(0, goal.target - goal.current);

  if (remaining <= 0) {
    return {
      percentage,
      remaining: 0,
      daysRemaining: 0,
      requiredMonthly: 0,
      status: "completed",
      statusLabel: "Completed",
    };
  }

  if (!goal.deadline) {
    return {
      percentage,
      remaining,
      daysRemaining: null,
      requiredMonthly: null,
      status: "on_track",
      statusLabel: "No deadline",
    };
  }

  const deadline = parseLedgerDate(goal.deadline);
  if (!deadline) {
    return {
      percentage,
      remaining,
      daysRemaining: null,
      requiredMonthly: null,
      status: "at_risk",
      statusLabel: "Invalid deadline",
    };
  }

  // Compare against local end-of-day on deadline so today's date isn't flagged overdue at 00:01
  const deadlineEnd = new Date(
    deadline.getFullYear(),
    deadline.getMonth(),
    deadline.getDate(),
    23,
    59,
    59,
    999
  );
  const diffMs = deadlineEnd.getTime() - now.getTime();
  const daysRemaining =
    diffMs < 0
      ? -Math.ceil(Math.abs(diffMs) / (1000 * 60 * 60 * 24))
      : Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffMs < 0) {
    return {
      percentage,
      remaining,
      daysRemaining,
      requiredMonthly: null,
      status: "overdue",
      statusLabel: "Overdue",
    };
  }

  const months = Math.max(daysRemaining / 30.4375, 1);
  const requiredMonthly = remaining / months;

  // Flag "At risk" if remaining share is disproportionately large relative to urgency (under 30 days with >25% left, or requires >50% of remaining target per month while <40% funded)
  const isAtRisk =
    (daysRemaining < 30 && percentage < 75) ||
    (months > 1 && requiredMonthly > goal.target * 0.35 && percentage < 50);

  const status: GoalStatus = isAtRisk ? "at_risk" : "on_track";

  return {
    percentage,
    remaining,
    daysRemaining,
    requiredMonthly,
    status,
    statusLabel: status === "at_risk" ? "At risk" : "On track",
  };
}
