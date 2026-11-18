import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useState } from "react";
import { getPrivateStorageKey, getPrivateStorageUserId } from "./privateStorage";

export interface StreakWheelSegment {
  id: string;
  label: string;
  rewardType: "xp";
  value: string;
  color: string;
  icon: string;
}

export const STREAK_WHEEL_SEGMENTS: StreakWheelSegment[] = [
  { id: "seg-1", label: "+5 points", rewardType: "xp", value: "5 points", color: "#10B981", icon: "flash" },
  { id: "seg-2", label: "+10 points", rewardType: "xp", value: "10 points", color: "#38BDF8", icon: "star" },
  { id: "seg-3", label: "+15 points", rewardType: "xp", value: "15 points", color: "#F59E0B", icon: "sparkles" },
  { id: "seg-4", label: "+20 points", rewardType: "xp", value: "20 points", color: "#059669", icon: "flash" },
];

export const STREAK_STORAGE_KEY = "@financeos_streak_data";

export interface StreakData {
  currentStreak: number;
  bestStreak: number;
  lastSpinTimestamp: number;
  totalXp: number;
}

export const DEFAULT_STREAK: StreakData = {
  currentStreak: 0,
  bestStreak: 0,
  lastSpinTimestamp: 0,
  totalXp: 0,
};

export function canSpinToday(lastSpinTime: number): boolean {
  if (!lastSpinTime) return true;
  if (!Number.isFinite(lastSpinTime)) return true;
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
  const [ready, setReady] = useState(false);
  const storageKey = getPrivateStorageKey(STREAK_STORAGE_KEY, getPrivateStorageUserId());

  useEffect(() => {
    let cancelled = false;
    setStreakData(DEFAULT_STREAK);
    setReady(false);
    AsyncStorage.getItem(storageKey).then((raw) => {
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          if (!cancelled && parsed && typeof parsed === "object") {
            setStreakData({
              currentStreak: Math.max(0, Number(parsed.currentStreak) || 0),
              bestStreak: Math.max(0, Number(parsed.bestStreak) || 0),
              lastSpinTimestamp: Math.max(0, Number(parsed.lastSpinTimestamp) || 0),
              totalXp: Math.max(0, Number(parsed.totalXp) || 0),
            });
          }
        } catch {}
      }
    }).catch(() => {}).finally(() => { if (!cancelled) setReady(true); });
    return () => { cancelled = true; };
  }, [storageKey]);

  const recordSpin = async (segment: StreakWheelSegment): Promise<StreakData | null> => {
    if (!ready) return null;
    const isSpinEligible = canSpinToday(streakData.lastSpinTimestamp);
    if (!isSpinEligible || segment.rewardType !== "xp") return null;
    const lastDate = streakData.lastSpinTimestamp ? new Date(streakData.lastSpinTimestamp) : null;
    const now = new Date();
    const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
    const lastWasYesterday = Boolean(lastDate && lastDate.getFullYear() === yesterday.getFullYear() && lastDate.getMonth() === yesterday.getMonth() && lastDate.getDate() === yesterday.getDate());
    const newStreak = streakData.currentStreak === 0 ? 1 : lastWasYesterday ? streakData.currentStreak + 1 : 1;
    const newBest = Math.max(newStreak, streakData.bestStreak);

    const xpGained = Math.max(0, parseInt(segment.value, 10) || 0);

    const updated: StreakData = {
      currentStreak: newStreak,
      bestStreak: newBest,
      lastSpinTimestamp: Date.now(),
      totalXp: streakData.totalXp + xpGained,
    };

    await AsyncStorage.setItem(storageKey, JSON.stringify(updated));
    setStreakData(updated);
    return updated;
  };

  return {
    streakData,
    ready,
    canSpin: ready && canSpinToday(streakData.lastSpinTimestamp),
    recordSpin,
    segments: STREAK_WHEEL_SEGMENTS,
  };
}

