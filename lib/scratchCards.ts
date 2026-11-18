import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useState } from "react";
import { getPrivateStorageKey, getPrivateStorageUserId } from "./privateStorage";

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
    id: "tip-1",
    title: "Set a cash reserve target",
    category: "wealth_tip",
    rewardValue: "MONEY TIP",
    description: "Estimate essential monthly expenses, choose a reserve target that fits your situation, and track the amount you have actually set aside.",
    accentColor: "#F59E0B",
    icon: "bulb-outline",
    isScratched: false,
    unlockedAt: "",
  },
  {
    id: "tip-2",
    title: "Review recurring payments",
    category: "milestone",
    rewardValue: "MONEY TIP",
    description: "Check the recurring payments you entered for outdated amounts and dates. This app does not scan bank activity or cancel services.",
    accentColor: "#10B981",
    icon: "shield-checkmark-outline",
    isScratched: false,
    unlockedAt: "",
  },
  {
    id: "tip-3",
    title: "Keep transaction records clear",
    category: "wealth_tip",
    rewardValue: "MONEY TIP",
    description: "Add a useful merchant, category, and date when you record a transaction so your summaries are easier to review.",
    accentColor: "#38BDF8",
    icon: "shield-outline",
    isScratched: false,
    unlockedAt: "",
  },
  {
    id: "tip-4",
    title: "Compare planned and actual spending",
    category: "wealth_tip",
    rewardValue: "MONEY TIP",
    description: "Use a budget as a planning limit, then compare it with recorded expenses. The budget does not move or restrict money.",
    accentColor: "#EC4899",
    icon: "trending-up-outline",
    isScratched: false,
    unlockedAt: "",
  },
];

export const SCRATCH_CARDS_STORAGE_KEY = "@financeos_mystery_scratch_cards:v2";

export function useScratchCards() {
  const [cards, setCards] = useState<MysteryCard[]>(INITIAL_SCRATCH_CARDS);
  const storageKey = getPrivateStorageKey(SCRATCH_CARDS_STORAGE_KEY, getPrivateStorageUserId());

  useEffect(() => {
    let cancelled = false;
    setCards(INITIAL_SCRATCH_CARDS);
    AsyncStorage.getItem(storageKey).then((raw) => {
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          if (!cancelled && Array.isArray(parsed)) {
            const scratchedIds = new Set(parsed.filter((card) => card && card.isScratched === true).map((card) => String(card.id)));
            setCards(INITIAL_SCRATCH_CARDS.map((card) => ({ ...card, isScratched: scratchedIds.has(card.id) })));
          }
        } catch {}
      }
    }).catch(() => {});
    return () => { cancelled = true; };
  }, [storageKey]);

  const revealCard = async (cardId: string): Promise<boolean> => {
    if (!INITIAL_SCRATCH_CARDS.some((card) => card.id === cardId)) return false;
    const updated = cards.map((c) =>
      c.id === cardId ? { ...c, isScratched: true } : c
    );
    await AsyncStorage.setItem(storageKey, JSON.stringify(updated));
    setCards(updated);
    return true;
  };

  const unscratchedCount = cards.filter((c) => !c.isScratched).length;

  return {
    cards,
    unscratchedCount,
    revealCard,
  };
}

