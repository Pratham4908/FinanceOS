import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useState } from "react";

export type AppIconId = "emerald" | "obsidian" | "aurum" | "cyber" | "amethyst" | "monochrome";

export interface AppIconConfig {
  id: AppIconId;
  name: string;
  subtitle: string;
  tag: string;
  primaryColor: string;
  secondaryColor: string;
  letterColor: string;
  borderColor: string;
  glowColor: string;
  gradient: [string, string];
}

export const APP_ICONS: Record<AppIconId, AppIconConfig> = {
  emerald: {
    id: "emerald",
    name: "Emerald Sovereign",
    subtitle: "Signature luxury wealth finish with 24k gold monogram",
    tag: "DEFAULT",
    primaryColor: "#064E3B",
    secondaryColor: "#047857",
    letterColor: "#FBBF24",
    borderColor: "rgba(52, 211, 153, 0.45)",
    glowColor: "rgba(16, 185, 129, 0.35)",
    gradient: ["#064E3B", "#022C22"],
  },
  obsidian: {
    id: "obsidian",
    name: "Obsidian Titanium",
    subtitle: "Matte satin stealth black with chrome accents",
    tag: "STEALTH",
    primaryColor: "#0F172A",
    secondaryColor: "#1E293B",
    letterColor: "#F8FAFC",
    borderColor: "rgba(148, 163, 184, 0.45)",
    glowColor: "rgba(255, 255, 255, 0.15)",
    gradient: ["#1E293B", "#0F172A"],
  },
  aurum: {
    id: "aurum",
    name: "Imperial Aurum",
    subtitle: "Solid 24k burnished royal gold luster",
    tag: "LUXURY",
    primaryColor: "#78350F",
    secondaryColor: "#B45309",
    letterColor: "#FEF08A",
    borderColor: "rgba(251, 191, 36, 0.55)",
    glowColor: "rgba(245, 158, 11, 0.35)",
    gradient: ["#B45309", "#78350F"],
  },
  cyber: {
    id: "cyber",
    name: "Cyberpunk 2077",
    subtitle: "Electric neon cyan and high-voltage magenta",
    tag: "NEON",
    primaryColor: "#0284C7",
    secondaryColor: "#9333EA",
    letterColor: "#38BDF8",
    borderColor: "rgba(56, 189, 248, 0.55)",
    glowColor: "rgba(56, 189, 248, 0.35)",
    gradient: ["#0284C7", "#7E22CE"],
  },
  amethyst: {
    id: "amethyst",
    name: "Royal Amethyst",
    subtitle: "Deep violet imperial velvet with starlight edge",
    tag: "ROYAL",
    primaryColor: "#4C1D95",
    secondaryColor: "#6D28D9",
    letterColor: "#DDD6FE",
    borderColor: "rgba(167, 139, 250, 0.45)",
    glowColor: "rgba(139, 92, 246, 0.35)",
    gradient: ["#6D28D9", "#4C1D95"],
  },
  monochrome: {
    id: "monochrome",
    name: "Architectural Ceramic",
    subtitle: "Pure minimalist ceramic contrast with obsidian glyph",
    tag: "MINIMAL",
    primaryColor: "#FFFFFF",
    secondaryColor: "#E2E8F0",
    letterColor: "#0F172A",
    borderColor: "rgba(15, 23, 42, 0.25)",
    glowColor: "rgba(0, 0, 0, 0.12)",
    gradient: ["#FFFFFF", "#CBD5E1"],
  },
};

export const APP_ICON_STORAGE_KEY = "@financeos_custom_app_icon";

const appIconListeners = new Set<(iconId: AppIconId) => void>();

export function useAppIcon() {
  const [currentIconId, setCurrentIconId] = useState<AppIconId>("emerald");

  useEffect(() => {
    let active = true;
    void AsyncStorage.getItem(APP_ICON_STORAGE_KEY).then((val) => {
      if (active && val && val in APP_ICONS) {
        setCurrentIconId(val as AppIconId);
      }
    });
    const onIconChange = (next: AppIconId) => {
      if (active) setCurrentIconId(next);
    };
    appIconListeners.add(onIconChange);
    return () => {
      active = false;
      appIconListeners.delete(onIconChange);
    };
  }, []);

  const selectAppIcon = async (iconId: AppIconId) => {
    setCurrentIconId(iconId);
    appIconListeners.forEach((fn) => fn(iconId));
    await AsyncStorage.setItem(APP_ICON_STORAGE_KEY, iconId);
  };

  return {
    currentIconId,
    activeIconConfig: APP_ICONS[currentIconId],
    selectAppIcon,
    allIcons: APP_ICONS,
  };
}

