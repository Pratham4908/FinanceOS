import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useState } from "react";

export interface StreakWheelSegment {
  id: string;
  label: string;
  rewardType: "xp" | "shield" | "multiplier" | "insight" | "badge";
  value: string;
  color: string;
  icon: string;
}

export const STREAK_WHEEL_SEGMENTS: StreakWheelSegment[] = [
  { id: "seg-1", label: "+50 XP", rewardType: "xp", value: "50 XP", color: "#10B981", icon: "flash" },
  { id: "seg-2", label: "Budget Shield", rewardType: "shield", value: "1-Day Shield", color: "#38BDF8", icon: "shield" },
  { id: "seg-3", label: "+100 XP", rewardType: "xp", value: "100 XP", color: "#F59E0B", icon: "star" },
  { id: "seg-4", label: "2x Multiplier", rewardType: "multiplier", value: "2x Streak", color: "#818CF8", icon: "trending-up" },
  { id: "seg-5", label: "Smart Insight", rewardType: "insight", value: "Weekly Alpha", color: "#EC4899", icon: "bulb" },
  { id: "seg-6", label: "+25 XP", rewardType: "xp", value: "25 XP", color: "#059669", icon: "sparkles" },
];

export const STREAK_STORAGE_KEY = "@financeos_streak_data";

export interface StreakData {
  currentStreak: number;
  bestStreak: number;
  lastSpinTimestamp: number;
  totalXp: number;
  activeShields: number;
}

const DEFAULT_STREAK: StreakData = {
  currentStreak: 3,
  bestStreak: 12,
  lastSpinTimestamp: 0,
  totalXp: 450,
  activeShields: 1,
};

export function canSpinToday(lastSpinTime: number): boolean {
  if (!lastSpinTime) return true;
  const now = new Date();
  const last = new Date(lastSpinTime);
  return (
    now.getFullYear() !== last.getFullYear() ||
    now.getMonth() !== last.getMonth() ||
    now.getDate() !== last.getDate()
  );
}

export function useStreakWheel() {
  const [streakData, setStreakData] = useState<StreakData>(DEFAULT_STREAK);

  useEffect(() => {
    AsyncStorage.getItem(STREAK_STORAGE_KEY).then((raw) => {
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          setStreakData({ ...DEFAULT_STREAK, ...parsed });
        } catch {}
      }
    });
  }, []);

  const recordSpin = async (segment: StreakWheelSegment) => {
    const isSpinEligible = canSpinToday(streakData.lastSpinTimestamp);
    const newStreak = isSpinEligible ? streakData.currentStreak + 1 : streakData.currentStreak;
    const newBest = Math.max(newStreak, streakData.bestStreak);

    let xpGained = 0;
    let shieldsGained = 0;
    if (segment.rewardType === "xp") {
      xpGained = parseInt(segment.value, 10) || 50;
    } else if (segment.rewardType === "shield") {
      shieldsGained = 1;
    }

    const updated: StreakData = {
      currentStreak: newStreak,
      bestStreak: newBest,
      lastSpinTimestamp: Date.now(),
      totalXp: streakData.totalXp + xpGained,
      activeShields: streakData.activeShields + shieldsGained,
    };

    setStreakData(updated);
    await AsyncStorage.setItem(STREAK_STORAGE_KEY, JSON.stringify(updated));
    return updated;
  };

  return {
    streakData,
    canSpin: canSpinToday(streakData.lastSpinTimestamp),
    recordSpin,
    segments: STREAK_WHEEL_SEGMENTS,
  };
}

