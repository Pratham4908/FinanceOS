import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useState } from "react";
import { getPrivateStorageKey } from "./privateStorage";

export interface FinancialHabit {
  id: string;
  title: string;
  subtitle: string;
  icon: string;
  xpReward: number;
  completed: boolean;
}

export const INITIAL_HABITS: FinancialHabit[] = [
  {
    id: "habit-balance",
    title: "Daily Balance Check",
    subtitle: "Inspect portfolio & cash cushion",
    icon: "eye-outline",
    xpReward: 25,
    completed: false,
  },
  {
    id: "habit-sms",
    title: "Review SMS Imports",
    subtitle: "Check messages you pasted into the ledger",
    icon: "chatbubble-ellipses-outline",
    xpReward: 30,
    completed: false,
  },
  {
    id: "habit-budget",
    title: "Zero-Leak Budget Review",
    subtitle: "Keep discretionary expenses under daily threshold",
    icon: "shield-checkmark-outline",
    xpReward: 40,
    completed: false,
  },
  {
    id: "habit-receipts",
    title: "Document Invoices & Tags",
    subtitle: "Tag business and tax-deductible items",
    icon: "receipt-outline",
    xpReward: 25,
    completed: false,
  },
];

export const HABITS_STORAGE_KEY = "@financeos_daily_habits_state";

export function getTodayDateKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function useDailyHabits() {
  const [habits, setHabits] = useState<FinancialHabit[]>(INITIAL_HABITS);
  const [lastDateKey, setLastDateKey] = useState<string>(getTodayDateKey());

  useEffect(() => {
    AsyncStorage.getItem(getPrivateStorageKey(HABITS_STORAGE_KEY)).then((raw) => {
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          const today = getTodayDateKey();
          if (parsed.dateKey === today && Array.isArray(parsed.habits)) {
            setHabits(parsed.habits);
            setLastDateKey(today);
          } else {
            // New calendar day: reset habits
            setHabits(INITIAL_HABITS);
            setLastDateKey(today);
          }
        } catch {}
      }
    }).catch(() => {});
  }, []);

  const toggleHabit = async (habitId: string) => {
    const updated = habits.map((h) =>
      h.id === habitId ? { ...h, completed: !h.completed } : h
    );
    const payload = {
      dateKey: getTodayDateKey(),
      habits: updated,
    };
    await AsyncStorage.setItem(getPrivateStorageKey(HABITS_STORAGE_KEY), JSON.stringify(payload));
    setHabits(updated);
    return updated;
  };

  const completedCount = habits.filter((h) => h.completed).length;
  const isAllCompleted = completedCount === habits.length;

  return {
    habits,
    completedCount,
    isAllCompleted,
    toggleHabit,
  };
}

