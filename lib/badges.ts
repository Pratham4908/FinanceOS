import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useState } from "react";

export type BadgeTier = "bronze" | "silver" | "gold" | "diamond";

export interface TrophyBadge {
  id: string;
  title: string;
  subtitle: string;
  tier: BadgeTier;
  color: string;
  borderColor: string;
  glowColor: string;
  icon: string;
  isUnlocked: boolean;
  unlockedDate?: string;
  criteria: string;
}

export const TROPHY_BADGES: TrophyBadge[] = [
  {
    id: "badge-zero-leak",
    title: "Zero-Leak Guardian",
    subtitle: "7 Consecutive Days in Budget",
    tier: "gold",
    color: "#F59E0B",
    borderColor: "#FBBF24",
    glowColor: "rgba(245, 158, 11, 0.3)",
    icon: "shield-checkmark",
    isUnlocked: true,
    unlockedDate: "Oct 28, 2026",
    criteria: "Maintained 0 unbudgeted expenses across 7 consecutive calendar days.",
  },
  {
    id: "badge-emergency",
    title: "Emergency Fund Starter",
    subtitle: "3 Months Reserves Stored",
    tier: "gold",
    color: "#10B981",
    borderColor: "#34D399",
    glowColor: "rgba(16, 185, 129, 0.3)",
    icon: "vault",
    isUnlocked: true,
    unlockedDate: "Oct 22, 2026",
    criteria: "Accumulated at least 3 months of essential fixed liabilities in liquid cash.",
  },
  {
    id: "badge-sms-autopilot",
    title: "SMS Auto-Pilot",
    subtitle: "50+ Real-Time Bank Alerts Synced",
    tier: "silver",
    color: "#38BDF8",
    borderColor: "#7DD3FC",
    glowColor: "rgba(56, 189, 248, 0.3)",
    icon: "flash",
    isUnlocked: true,
    unlockedDate: "Oct 30, 2026",
    criteria: "Seamlessly parsed and categorized over 50 live Indian bank SMS alerts.",
  },
  {
    id: "badge-sip-titan",
    title: "SIP Titan",
    subtitle: "Compound Interest Master",
    tier: "diamond",
    color: "#8B5CF6",
    borderColor: "#A78BFA",
    glowColor: "rgba(139, 92, 246, 0.3)",
    icon: "trending-up",
    isUnlocked: false,
    criteria: "Execute 6 consecutive monthly SIP investments without skipping a cycle.",
  },
  {
    id: "badge-centurion",
    title: "Centurion Saver",
    subtitle: "₹1,00,000 Milestone Crossed",
    tier: "diamond",
    color: "#EC4899",
    borderColor: "#F472B6",
    glowColor: "rgba(236, 72, 153, 0.3)",
    icon: "diamond",
    isUnlocked: false,
    criteria: "Cross net savings deposit balance of over ₹1,00,000 in your primary portfolio.",
  },
  {
    id: "badge-stealth",
    title: "Stealth High-Roller",
    subtitle: "Disguise Master",
    tier: "bronze",
    color: "#94A3B8",
    borderColor: "#CBD5E1",
    glowColor: "rgba(148, 163, 184, 0.2)",
    icon: "key",
    isUnlocked: true,
    unlockedDate: "Oct 31, 2026",
    criteria: "Activated stealth privacy disguise mode and PIN security.",
  },
];

export const BADGES_STORAGE_KEY = "@financeos_trophy_badges";

export function useTrophyBadges() {
  const [badges, setBadges] = useState<TrophyBadge[]>(TROPHY_BADGES);

  useEffect(() => {
    AsyncStorage.getItem(BADGES_STORAGE_KEY).then((raw) => {
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setBadges(parsed);
          }
        } catch {}
      }
    });
  }, []);

  const unlockedCount = badges.filter((b) => b.isUnlocked).length;

  return {
    badges,
    unlockedCount,
    totalCount: badges.length,
  };
}

