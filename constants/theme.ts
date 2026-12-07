export const darkColors = {
  // Ultra-Premium Obsidian & Canvas
  background: "#07090E",
  backgroundElevated: "#0B0F19",
  card: "#111625",
  cardElevated: "#161D32",
  cardGlass: "rgba(17, 22, 37, 0.85)",
  surface: "#1A233A",
  surfaceLight: "#202C48",
  surfaceBlue: "rgba(56, 189, 248, 0.12)",
  surfaceGreen: "rgba(16, 185, 129, 0.12)",
  surfaceRed: "rgba(244, 63, 94, 0.12)",
  surfaceGold: "rgba(245, 158, 11, 0.12)",

  // Luminous FinTech Accents
  primary: "#38BDF8", // Luminous Cyan / Sky
  primaryDeep: "#0284C7",
  onPrimary: "#042F2E",
  deepBlue: "#070B14",
  navy: "#0E1526",
  heroBg: "#0E1526",
  heroText: "#F8FAFC",
  heroSubText: "#94A3B8",
  onLightBlue: "#E0F2FE",
  lightBlue: "rgba(56, 189, 248, 0.15)",

  // Emerald & Wealth Growth
  green: "#10B981", // Luminous Emerald
  lightGreen: "rgba(16, 185, 129, 0.15)",
  emerald: "#10B981",
  mint: "#34D399",

  // Red & Expense Outflow
  red: "#F43F5E", // Neon Rose / Coral
  redDeep: "#E11D48",
  crimson: "#FB7185",
  lightRed: "rgba(244, 63, 94, 0.15)",
  rose: "#F43F5E",
  borderRed: "rgba(244, 63, 94, 0.25)",

  // Gold & Demat / Investments
  gold: "#F59E0B",
  lightGold: "rgba(245, 158, 11, 0.15)",
  amber: "#FBBF24",

  // Indigo / Violet
  violet: "#818CF8",
  lightViolet: "rgba(129, 140, 248, 0.15)",

  // High-Contrast Typography & Glass Hairlines
  ink: "#F8FAFC",
  text: "#F8FAFC",
  secondary: "#94A3B8",
  muted: "#64748B",
  border: "rgba(255, 255, 255, 0.09)",
  borderLight: "rgba(255, 255, 255, 0.14)",
  borderStrong: "rgba(255, 255, 255, 0.22)",
  borderHighlight: "rgba(56, 189, 248, 0.35)",
  track: "rgba(255, 255, 255, 0.08)",
  shadow: "#000000",
};

export const lightColors = {
  // Pure Ceramic & Titanium White
  background: "#F8FAFC",
  backgroundElevated: "#FFFFFF",
  card: "#FFFFFF",
  cardElevated: "#F1F5F9",
  cardGlass: "rgba(255, 255, 255, 0.92)",
  surface: "#E2E8F0",
  surfaceLight: "#CBD5E1",
  surfaceBlue: "rgba(2, 132, 199, 0.08)",
  surfaceGreen: "rgba(5, 150, 105, 0.08)",
  surfaceRed: "rgba(225, 29, 72, 0.08)",
  surfaceGold: "rgba(217, 119, 6, 0.08)",

  // Rich Royal Accents
  primary: "#0284C7", // Rich Cerulean
  primaryDeep: "#0369A1",
  onPrimary: "#FFFFFF",
  deepBlue: "#F0F9FF",
  navy: "#E0F2FE",
  heroBg: "#0F172A",
  heroText: "#FFFFFF",
  heroSubText: "#CBD5E1",
  onLightBlue: "#0369A1",
  lightBlue: "rgba(2, 132, 199, 0.12)",

  // Deep Emerald & Growth
  green: "#059669",
  lightGreen: "rgba(5, 150, 105, 0.12)",
  emerald: "#059669",
  mint: "#10B981",

  // Ruby & Expense Outflow
  red: "#E11D48",
  redDeep: "#BE123C",
  crimson: "#E11D48",
  lightRed: "rgba(225, 29, 72, 0.12)",
  rose: "#E11D48",
  borderRed: "rgba(225, 29, 72, 0.20)",

  // Amber & Demat
  gold: "#D97706",
  lightGold: "rgba(217, 119, 6, 0.12)",
  amber: "#D97706",

  // Indigo / Violet
  violet: "#6366F1",
  lightViolet: "rgba(99, 102, 241, 0.12)",

  // Crisp Obsidian Ink & Subtle Borders
  ink: "#0F172A",
  text: "#0F172A",
  secondary: "#475569",
  muted: "#64748B",
  border: "rgba(15, 23, 42, 0.08)",
  borderLight: "rgba(15, 23, 42, 0.14)",
  borderStrong: "rgba(15, 23, 42, 0.22)",
  borderHighlight: "rgba(2, 132, 199, 0.35)",
  track: "rgba(15, 23, 42, 0.06)",
  shadow: "rgba(15, 23, 42, 0.06)",
};

import { Appearance } from "react-native";
import { useSyncExternalStore } from "react";

export type ThemeColors = typeof darkColors;
export type ThemeMode = "dark" | "light" | "system";
export const THEME_STORAGE_KEY = "finance-os-theme";

export function resolveEffectiveTheme(mode: ThemeMode): "dark" | "light" {
  if (mode === "system") {
    if (typeof window !== "undefined" && window.matchMedia) {
      return window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
    }
    const scheme = Appearance.getColorScheme();
    return scheme === "light" ? "light" : "dark";
  }
  return mode === "light" ? "light" : "dark";
}

export function getInitialTheme(): ThemeMode {
  if (typeof window !== "undefined" && typeof localStorage !== "undefined") {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY) as ThemeMode | null;
      if (saved && (saved === "dark" || saved === "light" || saved === "system")) {
        return saved;
      }
    } catch {}
  }
  return "dark";
}

let currentThemeMode: ThemeMode = getInitialTheme();
let currentEffectiveTheme: "dark" | "light" = resolveEffectiveTheme(currentThemeMode);

type ThemeListener = () => void;
const themeListeners = new Set<ThemeListener>();

export function subscribeTheme(listener: ThemeListener) {
  themeListeners.add(listener);
  return () => {
    themeListeners.delete(listener);
  };
}

export function getThemeSnapshot(): string {
  return currentEffectiveTheme;
}

const initialEffective = currentEffectiveTheme;
export const colors: ThemeColors = { ...(initialEffective === "light" ? lightColors : darkColors) };
export const isLight = initialEffective === "light";

if (typeof document !== "undefined") {
  try {
    document.documentElement.style.backgroundColor = colors.background;
    document.body.style.backgroundColor = colors.background;
    document.documentElement.setAttribute("data-theme", initialEffective);
    document.body.setAttribute("data-theme", initialEffective);
  } catch {}
}

export function applyTheme(mode: ThemeMode): ThemeColors {
  currentThemeMode = mode;
  const effective = resolveEffectiveTheme(mode);
  currentEffectiveTheme = effective;
  const target = effective === "light" ? lightColors : darkColors;
  Object.assign(colors, target);
  (colors as any).isLight = effective === "light";

  if (typeof window !== "undefined" && typeof localStorage !== "undefined") {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, mode);
    } catch {}
  }

  if (typeof document !== "undefined") {
    try {
      document.documentElement.style.backgroundColor = target.background;
      document.body.style.backgroundColor = target.background;
      document.documentElement.setAttribute("data-theme", effective);
      document.body.setAttribute("data-theme", effective);
      const root = document.getElementById("root");
      if (root) root.style.backgroundColor = target.background;
    } catch {}
  }

  themeListeners.forEach((listener) => {
    try {
      listener();
    } catch {}
  });

  return colors;
}

if (Appearance && typeof Appearance.addChangeListener === "function") {
  Appearance.addChangeListener(() => {
    if (currentThemeMode === "system") {
      applyTheme("system");
    }
  });
}

export function getThemeColors(mode: ThemeMode): ThemeColors {
  const effective = resolveEffectiveTheme(mode);
  return effective === "light" ? lightColors : darkColors;
}

export function useTheme() {
  const snapshot = useSyncExternalStore(subscribeTheme, getThemeSnapshot, () => "dark");
  const effectiveTheme: "dark" | "light" = snapshot === "light" ? "light" : "dark";
  const isLight = effectiveTheme === "light";
  const activeColors: ThemeColors = isLight ? lightColors : darkColors;

  return {
    themeMode: currentThemeMode,
    effectiveTheme,
    isLight,
    colors: activeColors,
  };
}

export const radius = {
  xs: 6,
  sm: 10,
  md: 16,
  lg: 22,
  xl: 30,
  pill: 999
};


