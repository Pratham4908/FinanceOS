export interface SubscriptionItem {
  id: string;
  name: string;
  category: "entertainment" | "utility" | "fitness" | "cloud" | "work";
  cost: number;
  billingCycle: "monthly" | "yearly";
  renewalDayOfMonth: number; // 1 to 31
  icon: string;
  accentColor: string;
  status: "active" | "flagged_cancel" | "paused";
}

export interface SubscriptionSummary {
  totalMonthlyCommitment: number;
  totalYearlyProjected: number;
  activeCount: number;
  upcomingRenewals7Days: SubscriptionItem[];
  subscriptions: SubscriptionItem[];
}

export const DEFAULT_SUBSCRIPTIONS: SubscriptionItem[] = [
  {
    id: "sub-1",
    name: "Netflix Premium 4K",
    category: "entertainment",
    cost: 649,
    billingCycle: "monthly",
    renewalDayOfMonth: 5,
    icon: "film",
    accentColor: "#E50914",
    status: "active",
  },
  {
    id: "sub-2",
    name: "Spotify Duo Family",
    category: "entertainment",
    cost: 149,
    billingCycle: "monthly",
    renewalDayOfMonth: 12,
    icon: "musical-notes",
    accentColor: "#1DB954",
    status: "active",
  },
  {
    id: "sub-3",
    name: "Cult.fit Elite Pass",
    category: "fitness",
    cost: 1750,
    billingCycle: "monthly",
    renewalDayOfMonth: 18,
    icon: "barbell",
    accentColor: "#F59E0B",
    status: "active",
  },
  {
    id: "sub-4",
    name: "Google One 2TB Cloud",
    category: "cloud",
    cost: 650,
    billingCycle: "monthly",
    renewalDayOfMonth: 24,
    icon: "cloud",
    accentColor: "#4285F4",
    status: "active",
  },
  {
    id: "sub-5",
    name: "Airtel Xstream Fiber",
    category: "utility",
    cost: 999,
    billingCycle: "monthly",
    renewalDayOfMonth: 28,
    icon: "wifi",
    accentColor: "#EF4444",
    status: "active",
  },
];

export function getDaysUntilRenewal(renewalDay: number, currentDay: number = new Date().getDate()): number {
  if (renewalDay >= currentDay) {
    return renewalDay - currentDay;
  }
  // Days remaining in month + target day in next month (approx 30)
  return 30 - currentDay + renewalDay;
}

export function computeSubscriptionSummary(
  subs: SubscriptionItem[] = DEFAULT_SUBSCRIPTIONS,
  currentDay: number = new Date().getDate()
): SubscriptionSummary {
  const activeSubs = subs.filter((s) => s.status === "active");

  const totalMonthlyCommitment = activeSubs.reduce((sum, s) => {
    return sum + (s.billingCycle === "monthly" ? s.cost : Math.round(s.cost / 12));
  }, 0);

  const totalYearlyProjected = totalMonthlyCommitment * 12;

  const upcomingRenewals7Days = activeSubs.filter((s) => {
    const days = getDaysUntilRenewal(s.renewalDayOfMonth, currentDay);
    return days <= 7;
  });

  return {
    totalMonthlyCommitment,
    totalYearlyProjected,
    activeCount: activeSubs.length,
    upcomingRenewals7Days,
    subscriptions: subs,
  };
}

export function toggleFlagCancelSubscription(
  subs: SubscriptionItem[],
  subId: string
): SubscriptionItem[] {
  return subs.map((s) => {
    if (s.id === subId) {
      const nextStatus = s.status === "flagged_cancel" ? "active" : "flagged_cancel";
      return { ...s, status: nextStatus };
    }
    return s;
  });
}

