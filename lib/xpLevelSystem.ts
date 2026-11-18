import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useState } from "react";
import { getPrivateStorageKey, getPrivateStorageUserId } from "./privateStorage";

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
    perks: ["Points are cosmetic", "No premium features unlock from points"],
  },
  {
    level: 2,
    name: "Disciplined Builder",
    minXp: 500,
    maxXp: 1499,
    color: "#38BDF8", // Cyan
    badgeIcon: "hammer-outline",
    perks: ["Progress level display", "Local points history"],
  },
  {
    level: 3,
    name: "Capital Allocator",
    minXp: 1500,
    maxXp: 3499,
    color: "#F59E0B", // Gold
    badgeIcon: "trophy-outline",
    perks: ["Progress level display", "Local points history"],
  },
  {
    level: 4,
    name: "Sovereign Strategist",
    minXp: 3500,
    maxXp: 6999,
    color: "#10B981", // Emerald
    badgeIcon: "shield-checkmark-outline",
    perks: ["Progress level display", "Local points history"],
  },
  {
    level: 5,
    name: "Wealth Architect",
    minXp: 7000,
    maxXp: 999999,
    color: "#8B5CF6", // Amethyst / Diamond
    badgeIcon: "diamond-outline",
    perks: ["Progress level display", "Local points history"],
  },
];

export const XP_STORAGE_KEY = "@financeos_user_xp_profile:v2";

export interface XpProfile {
  totalXp: number;
  level: number;
  rankName: string;
  history: Array<{ id: string; action: string; xp: number; timestamp: number }>;
}

const DEFAULT_XP_PROFILE: XpProfile = { totalXp: 0, level: 1, rankName: "Novice Saver", history: [] };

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
  const storageKey = getPrivateStorageKey(XP_STORAGE_KEY, getPrivateStorageUserId());

  useEffect(() => {
    let cancelled = false;
    setProfile(DEFAULT_XP_PROFILE);
    AsyncStorage.getItem(storageKey).then((raw) => {
      if (raw) {
        try {
          const parsed = JSON.parse(raw) as Partial<XpProfile>;
          if (!cancelled && parsed && typeof parsed === "object") {
            const totalXp = Math.max(0, Number(parsed.totalXp) || 0);
            const rank = calculateRank(totalXp);
            setProfile({ totalXp, level: rank.level, rankName: rank.name, history: Array.isArray(parsed.history) ? parsed.history.filter((item) => item && typeof item.action === "string" && Number.isFinite(item.xp) && Number.isFinite(item.timestamp)).slice(0, 20) : [] });
          }
        } catch {}
      }
    }).catch(() => {});
    return () => { cancelled = true; };
  }, [storageKey]);

  const addXp = async (action: string, amount: number) => {
    if (!Number.isFinite(amount) || amount <= 0 || !action.trim()) throw new Error("Points require a valid action and positive amount.");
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
    await AsyncStorage.setItem(storageKey, JSON.stringify(updated));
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

