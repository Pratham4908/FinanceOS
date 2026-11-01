import { RecurringRule } from "./store";
import { Transaction } from "./types";

export interface VampireDrainItem {
  id: string;
  name: string;
  monthlyAmount: number;
  category: string;
  frequency: "monthly" | "yearly" | "weekly";
  daysSinceLastActiveUse?: number;
  severity: "high" | "medium" | "low";
  tenYearOpportunityCost: number; // if invested in SIP @ 12% CAGR
  cancellationUrl?: string;
  cancelGuide: string;
}

export interface VampireDrainReport {
  totalMonthlyDrain: number;
  annualDrain: number;
  tenYearWealthLost: number;
  drains: VampireDrainItem[];
  highRiskCount: number;
  drainScore: number; // 0-100 (100 = leak-free, 0 = severe drain)
}

/**
 * Calculates 10-year future value of a monthly outflow compounding at 12% annual return (1% monthly).
 * FV = P * [ ((1 + r)^n - 1) / r ] * (1 + r)
 */
export function calculateTenYearOpportunityCost(monthlyAmount: number, annualReturnRate = 0.12): number {
  const r = annualReturnRate / 12;
  const n = 120; // 10 years * 12 months
  if (r <= 0 || monthlyAmount <= 0) return monthlyAmount * n;

  const fv = monthlyAmount * ((Math.pow(1 + r, n) - 1) / r) * (1 + r);
  return Math.round(fv);
}

/**
 * Common vampire candidates: streaming OTT, micro-cloud storage, dating apps, duplicate gym, forgotten VPNs.
 */
export const KNOWN_VAMPIRE_PATTERNS = [
  { pattern: /netflix/i, name: "Netflix", guide: "Open netflix.com/youraccount to downgrade or pause." },
  { pattern: /prime|amazon video/i, name: "Prime Video", guide: "Manage memberships under amazon.in/mc." },
  { pattern: /spotify/i, name: "Spotify Premium", guide: "Switch to Spotify Free in account overview." },
  { pattern: /hotstar|disney/i, name: "Disney+ Hotstar", guide: "Cancel auto-renewal in Google Play Subscriptions." },
  { pattern: /youtube.*premium/i, name: "YouTube Premium", guide: "Cancel at youtube.com/paid_memberships." },
  { pattern: /icloud|apple\.com/i, name: "Apple iCloud", guide: "Settings > Apple ID > Subscriptions on iOS." },
  { pattern: /google.*one/i, name: "Google One Storage", guide: "one.google.com/settings > Cancel membership." },
  { pattern: /tinder|bumble/i, name: "Dating Subscription", guide: "Cancel auto-renew in app store subscriptions." },
  { pattern: /gym|fitness/i, name: "Gym Membership", guide: "Request freeze or cancel auto-debit with your bank." },
];

/**
 * Scans recurring items and recent repetitive transactions for vampire drains.
 */
export function auditVampireDrains(
  recurring: RecurringRule[] = [],
  transactions: Transaction[] = []
): VampireDrainReport {
  const detectedDrains: VampireDrainItem[] = [];

  // 1. Audit explicit recurring subscriptions
  for (const item of recurring) {
    if (item.type !== "expense") continue;

    const normalizedName = item.name.toLowerCase();
    const matched = KNOWN_VAMPIRE_PATTERNS.find((p) => p.pattern.test(normalizedName));

    const monthlyAmount =
      item.frequency === "yearly"
        ? Math.round(item.amount / 12)
        : item.frequency === "weekly"
        ? Math.round(item.amount * 4.33)
        : item.amount;

    const oppCost = calculateTenYearOpportunityCost(monthlyAmount);
    const severity: "high" | "medium" | "low" =
      monthlyAmount >= 1000 ? "high" : monthlyAmount >= 399 ? "medium" : "low";

    detectedDrains.push({
      id: item.id,
      name: item.name,
      monthlyAmount,
      category: item.category || "Subscriptions",
      frequency: item.frequency === "yearly" || item.frequency === "weekly" ? item.frequency : "monthly",
      severity,
      tenYearOpportunityCost: oppCost,
      cancelGuide: matched ? matched.guide : "Check app settings or Google Play / App Store Subscriptions.",
    });
  }

  // 2. If user has no recurring logged yet, identify recurring transactions from expense history
  if (detectedDrains.length === 0 && transactions.length > 0) {
    const merchantSpendCounts: Record<string, { total: number; count: number; name: string }> = {};

    for (const tx of transactions) {
      if (tx.type !== "expense") continue;
      const m = tx.merchant || tx.category || "Unknown";
      if (!merchantSpendCounts[m]) merchantSpendCounts[m] = { total: 0, count: 0, name: m };
      merchantSpendCounts[m].total += tx.amount;
      merchantSpendCounts[m].count += 1;
    }

    for (const [key, data] of Object.entries(merchantSpendCounts)) {
      if (data.count >= 2) {
        const matched = KNOWN_VAMPIRE_PATTERNS.find((p) => p.pattern.test(key));
        if (matched) {
          const avgMonthly = Math.round(data.total / Math.max(1, data.count));
          const oppCost = calculateTenYearOpportunityCost(avgMonthly);

          detectedDrains.push({
            id: `vamp-${key.replace(/\s+/g, "-")}`,
            name: matched.name,
            monthlyAmount: avgMonthly,
            category: "Entertainment",
            frequency: "monthly",
            severity: avgMonthly >= 1000 ? "high" : "medium",
            tenYearOpportunityCost: oppCost,
            cancelGuide: matched.guide,
          });
        }
      }
    }
  }

  // Calculate totals
  const totalMonthlyDrain = detectedDrains.reduce((sum, d) => sum + d.monthlyAmount, 0);
  const annualDrain = totalMonthlyDrain * 12;
  const tenYearWealthLost = detectedDrains.reduce((sum, d) => sum + d.tenYearOpportunityCost, 0);
  const highRiskCount = detectedDrains.filter((d) => d.severity === "high").length;

  const drainScore = Math.max(
    20,
    Math.min(100, Math.round(100 - (totalMonthlyDrain / 500) * 8))
  );

  return {
    totalMonthlyDrain,
    annualDrain,
    tenYearWealthLost,
    drains: detectedDrains.sort((a, b) => b.monthlyAmount - a.monthlyAmount),
    highRiskCount,
    drainScore,
  };
}
