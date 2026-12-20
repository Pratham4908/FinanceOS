import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useRef, useState } from "react";

export type AmbientMoodId = "auto" | "sunrise" | "daylight" | "midnight";

export interface AmbientMoodConfig {
  id: "sunrise" | "daylight" | "midnight";
  name: string;
  tagline: string;
  hours: string;
  primaryAccent: string;
  secondaryAccent: string;
  glowColor: string;
  gradient: [string, string, string];
  icon: "sunny" | "leaf" | "moon";
}

export const AMBIENT_MOODS: Record<"sunrise" | "daylight" | "midnight", AmbientMoodConfig> = {
  sunrise: {
    id: "sunrise",
    name: "Sunrise Aurum",
    tagline: "Morning Golden Hour Capital Growth",
    hours: "05:00 – 12:00",
    primaryAccent: "#F59E0B",
    secondaryAccent: "#D97706",
    glowColor: "rgba(245, 158, 11, 0.25)",
    gradient: ["#1F1604", "#0F0B02", "#07090E"],
    icon: "sunny",
  },
  daylight: {
    id: "daylight",
    name: "Executive Emerald",
    tagline: "Prime Business & Market Hours",
    hours: "12:00 – 18:00",
    primaryAccent: "#10B981",
    secondaryAccent: "#059669",
    glowColor: "rgba(16, 185, 129, 0.25)",
    gradient: ["#041F18", "#020F0C", "#07090E"],
    icon: "leaf",
  },
  midnight: {
    id: "midnight",
    name: "Midnight OLED",
    tagline: "Stealth Portfolios & Starlight Vault",
    hours: "18:00 – 05:00",
    primaryAccent: "#38BDF8",
    secondaryAccent: "#818CF8",
    glowColor: "rgba(56, 189, 248, 0.22)",
    gradient: ["#060B1C", "#02030A", "#000000"],
    icon: "moon",
  },
};

export const AMBIENT_STORAGE_KEY = "@financeos_ambient_mood";

export function resolveTimeOfDay(hour: number = new Date().getHours()): "sunrise" | "daylight" | "midnight" {
  if (hour >= 5 && hour < 12) {
    return "sunrise";
  }
  if (hour >= 12 && hour < 18) {
    return "daylight";
  }
  return "midnight";
}

const ambientListeners = new Set<(mood: AmbientMoodId) => void>();

export function useAmbientMood() {
  const [moodSetting, setMoodSetting] = useState<AmbientMoodId>("auto");
  const moodSettingRef = useRef<AmbientMoodId>("auto");
  const [resolvedMood, setResolvedMood] = useState<"sunrise" | "daylight" | "midnight">(() =>
    resolveTimeOfDay()
  );

  useEffect(() => {
    let active = true;
    void AsyncStorage.getItem(AMBIENT_STORAGE_KEY).then((val) => {
      if (!active) return;
      if (val === "sunrise" || val === "daylight" || val === "midnight" || val === "auto") {
        moodSettingRef.current = val;
        setMoodSetting(val);
        setResolvedMood(val === "auto" ? resolveTimeOfDay() : val);
      }
    });

    const onMoodChange = (next: AmbientMoodId) => {
      if (!active) return;
      moodSettingRef.current = next;
      setMoodSetting(next);
      setResolvedMood(next === "auto" ? resolveTimeOfDay() : next);
    };
    ambientListeners.add(onMoodChange);

    const interval = setInterval(() => {
      if (moodSettingRef.current === "auto") {
        setResolvedMood(resolveTimeOfDay());
      }
    }, 60000);

    return () => {
      active = false;
      ambientListeners.delete(onMoodChange);
      clearInterval(interval);
    };
  }, []);

  const selectMood = async (newMood: AmbientMoodId) => {
    moodSettingRef.current = newMood;
    setMoodSetting(newMood);
    setResolvedMood(newMood === "auto" ? resolveTimeOfDay() : newMood);
    ambientListeners.forEach((fn) => fn(newMood));
    await AsyncStorage.setItem(AMBIENT_STORAGE_KEY, newMood);
  };

  const activeConfig = AMBIENT_MOODS[resolvedMood];

  return {
    moodSetting,
    resolvedMood,
    activeConfig,
    selectMood,
    allMoods: AMBIENT_MOODS,
  };
}

