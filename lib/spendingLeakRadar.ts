export type LeakCategory = "zombie_sub" | "duplicate_charge" | "micro_leak" | "price_creep";

export interface SpendingLeakItem {
  id: string;
  category: LeakCategory;
  title: string;
  merchant: string;
  amount: number;
  monthlyImpact: number;
  severity: "high" | "medium" | "low";
  description: string;
  actionText: string;
  isResolved: boolean;
}

export interface LeakScanResult {
  scanTimestamp: string;
  totalMonthlyDrain: number;
  annualPotentialSavings: number;
  leaks: SpendingLeakItem[];
}

export const INITIAL_SPENDING_LEAKS: SpendingLeakItem[] = [
  {
    id: "leak-1",
    category: "price_creep",
    title: "Silent Price Increase (+₹150)",
    merchant: "Netflix Premium",
    amount: 649,
    monthlyImpact: 150,
    severity: "medium",
    description: "Plan increased from ₹499 to ₹649 without explicit confirmation.",
    actionText: "Downgrade Plan",
    isResolved: false,
  },
  {
    id: "leak-2",
    category: "micro_leak",
    title: "18 Micro-Deliveries This Month",
    merchant: "Blinkit / Zepto Small Carts",
    amount: 1420,
    monthlyImpact: 1420,
    severity: "high",
    description: "Frequent ₹49-₹99 delivery fee surcharges and impulse add-ons.",
    actionText: "Batch Orders",
    isResolved: false,
  },
  {
    id: "leak-3",
    category: "duplicate_charge",
    title: "Suspected Double Charge",
    merchant: "Cafe Coffee Day",
    amount: 380,
    monthlyImpact: 380,
    severity: "high",
    description: "Two identical ₹380 debits within 9 minutes on Oct 28.",
    actionText: "Dispute Charge",
    isResolved: false,
  },
  {
    id: "leak-4",
    category: "zombie_sub",
    title: "Unused Cloud Storage Tier",
    merchant: "Google One 2TB",
    amount: 650,
    monthlyImpact: 650,
    severity: "low",
    description: "Currently utilizing only 82GB out of 2,000GB capacity.",
    actionText: "Switch to 100GB",
    isResolved: false,
  },
];

export function runSpendingLeakScan(customLeaks?: SpendingLeakItem[]): LeakScanResult {
  const leaks = customLeaks || INITIAL_SPENDING_LEAKS;
  const activeLeaks = leaks.filter((l) => !l.isResolved);
  const totalMonthlyDrain = activeLeaks.reduce((sum, l) => sum + l.monthlyImpact, 0);
  const annualPotentialSavings = totalMonthlyDrain * 12;

  return {
    scanTimestamp: new Date().toISOString(),
    totalMonthlyDrain,
    annualPotentialSavings,
    leaks,
  };
}

export function resolveSpendingLeak(
  leaks: SpendingLeakItem[],
  leakId: string
): SpendingLeakItem[] {
  return leaks.map((l) => (l.id === leakId ? { ...l, isResolved: true } : l));
}

