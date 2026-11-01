import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useState } from "react";

export interface SaverRankTier {
  level: number;
  name: string;
  minXp: number;
  maxXp: number;
  color: string;
  badgeIcon: string;
  perks: string[];
}

export const SAVER_RANKS: SaverRankTier[] = [
  {
    level: 1,
    name: "Novice Saver",
    minXp: 0,
    maxXp: 499,
    color: "#94A3B8", // Slate
    badgeIcon: "leaf-outline",
    perks: ["Basic Budget Tracking", "Live SMS Auto-Sync"],
  },
  {
    level: 2,
    name: "Disciplined Builder",
    minXp: 500,
    maxXp: 1499,
    color: "#38BDF8", // Cyan
    badgeIcon: "hammer-outline",
    perks: ["Stealth Privacy Mode", "Interactive Heatmap Zoom"],
  },
  {
    level: 3,
    name: "Capital Allocator",
    minXp: 1500,
    maxXp: 3499,
    color: "#F59E0B", // Gold
    badgeIcon: "trophy-outline",
    perks: ["Daily Streak Wheel Access", "1.2x XP Multiplier"],
  },
  {
    level: 4,
    name: "Sovereign Strategist",
    minXp: 3500,
    maxXp: 6999,
    color: "#10B981", // Emerald
    badgeIcon: "shield-checkmark-outline",
    perks: ["Audit Vault Receipts", "Custom Luxury App Skins"],
  },
  {
    level: 5,
    name: "Wealth Architect",
    minXp: 7000,
    maxXp: 999999,
    color: "#8B5CF6", // Amethyst / Diamond
    badgeIcon: "diamond-outline",
    perks: ["Bespoke Concierge AI", "Infinite Streak Shield Reserve"],
  },
];

export const XP_STORAGE_KEY = "@financeos_user_xp_profile";

export interface XpProfile {
  totalXp: number;
  level: number;
  rankName: string;
  history: Array<{ id: string; action: string; xp: number; timestamp: number }>;
}

const DEFAULT_XP_PROFILE: XpProfile = {
  totalXp: 650,
  level: 2,
  rankName: "Disciplined Builder",
  history: [
    { id: "xp-1", action: "Daily SMS Auto-Sync", xp: 50, timestamp: Date.now() - 3600000 },
    { id: "xp-2", action: "Discipline Streak Spin", xp: 100, timestamp: Date.now() - 7200000 },
  ],
};

export function calculateRank(xp: number): SaverRankTier {
  for (let i = SAVER_RANKS.length - 1; i >= 0; i--) {
    if (xp >= SAVER_RANKS[i].minXp) {
      return SAVER_RANKS[i];
    }
  }
  return SAVER_RANKS[0];
}

export function useSaverXp() {
  const [profile, setProfile] = useState<XpProfile>(DEFAULT_XP_PROFILE);

  useEffect(() => {
    AsyncStorage.getItem(XP_STORAGE_KEY).then((raw) => {
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          setProfile({ ...DEFAULT_XP_PROFILE, ...parsed });
        } catch {}
      }
    });
  }, []);

  const addXp = async (action: string, amount: number) => {
    const newTotal = profile.totalXp + amount;
    const newRank = calculateRank(newTotal);

    const updated: XpProfile = {
      totalXp: newTotal,
      level: newRank.level,
      rankName: newRank.name,
      history: [
        { id: `xp-${Date.now()}`, action, xp: amount, timestamp: Date.now() },
        ...profile.history.slice(0, 19),
      ],
    };

    setProfile(updated);
    await AsyncStorage.setItem(XP_STORAGE_KEY, JSON.stringify(updated));
    return {
      updated,
      didLevelUp: newRank.level > profile.level,
      newRank,
    };
  };

  const currentRank = calculateRank(profile.totalXp);
  const nextRank = SAVER_RANKS.find((r) => r.level === currentRank.level + 1);

  const xpInCurrentLevel = profile.totalXp - currentRank.minXp;
  const xpNeededForLevel = nextRank ? nextRank.minXp - currentRank.minXp : 1000;
  const progressRatio = Math.min(1, Math.max(0, xpInCurrentLevel / xpNeededForLevel));

  return {
    profile,
    currentRank,
    nextRank,
    progressRatio,
    addXp,
    allRanks: SAVER_RANKS,
  };
}

