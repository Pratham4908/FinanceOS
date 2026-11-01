import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useState } from "react";

export interface MysteryCard {
  id: string;
  title: string;
  category: "wealth_tip" | "perk" | "milestone" | "shield";
  rewardValue: string;
  description: string;
  accentColor: string;
  icon: string;
  isScratched: boolean;
  unlockedAt: string;
}

export const INITIAL_SCRATCH_CARDS: MysteryCard[] = [
  {
    id: "card-1",
    title: "Wealth Automation Secret",
    category: "wealth_tip",
    rewardValue: "+150 Wealth XP",
    description: "Route at least 20% of income into liquid reserves within 24h of salary credit to neutralize lifestyle inflation.",
    accentColor: "#F59E0B",
    icon: "bulb-outline",
    isScratched: false,
    unlockedAt: new Date().toISOString(),
  },
  {
    id: "card-2",
    title: "Emergency Cushion Milestone",
    category: "milestone",
    rewardValue: "Milestone Badge",
    description: "Your emergency reserve covers 3.2 months of fixed expenses. You're in the top 15% of disciplined savers!",
    accentColor: "#10B981",
    icon: "shield-checkmark-outline",
    isScratched: false,
    unlockedAt: new Date().toISOString(),
  },
  {
    id: "card-3",
    title: "Streak Guardian Shield",
    category: "shield",
    rewardValue: "+1 Discipline Shield",
    description: "Protects your active streak against an unplanned no-log day.",
    accentColor: "#38BDF8",
    icon: "shield-outline",
    isScratched: false,
    unlockedAt: new Date().toISOString(),
  },
  {
    id: "card-4",
    title: "Weekend Outflow Guardian",
    category: "perk",
    rewardValue: "2x Weekend XP",
    description: "Keep dining and leisure within ₹3,500 this weekend to earn double discipline XP.",
    accentColor: "#EC4899",
    icon: "trending-up-outline",
    isScratched: false,
    unlockedAt: new Date().toISOString(),
  },
];

export const SCRATCH_CARDS_STORAGE_KEY = "@financeos_mystery_scratch_cards";

export function useScratchCards() {
  const [cards, setCards] = useState<MysteryCard[]>(INITIAL_SCRATCH_CARDS);

  useEffect(() => {
    AsyncStorage.getItem(SCRATCH_CARDS_STORAGE_KEY).then((raw) => {
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setCards(parsed);
          }
        } catch {}
      }
    });
  }, []);

  const revealCard = async (cardId: string) => {
    const updated = cards.map((c) =>
      c.id === cardId ? { ...c, isScratched: true } : c
    );
    setCards(updated);
    await AsyncStorage.setItem(SCRATCH_CARDS_STORAGE_KEY, JSON.stringify(updated));
  };

  const unscratchedCount = cards.filter((c) => !c.isScratched).length;

  return {
    cards,
    unscratchedCount,
    revealCard,
  };
}

