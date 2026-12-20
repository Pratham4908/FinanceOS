import { useEffect, useRef } from "react";
import { BackHandler, Platform } from "react-native";
import { router } from "expo-router";

/**
 * Safely navigates back to the previous screen in the navigation stack,
 * falling back to a known root route when the stack has no prior entry.
 */
export function safeGoBack(fallbackRoute: string = "/(tabs)/home"): void {
  if (router.canGoBack()) {
    router.back();
    return;
  }
  router.replace(fallbackRoute as any);
}

/**
 * Resolves the safe fallback route when a user presses Back on a screen
 * that has no stack history (for example, after a deep link or replace).
 */
export function resolveBackFallbackRoute(pathname: string): string | null {
  if (!pathname || pathname === "/" || pathname === "/(tabs)/home" || pathname === "/home") {
    return null;
  }
  if (pathname === "/auth" || pathname === "/auth/index") {
    return null;
  }
  if (pathname.startsWith("/auth/")) {
    return "/auth";
  }
  if (
    pathname === "/accounts" ||
    pathname === "/more-assets" ||
    pathname === "/more-analytics" ||
    pathname === "/alerts" ||
    pathname === "/sms-tracker" ||
    pathname === "/settings" ||
    pathname === "/reports" ||
    pathname === "/insights" ||
    pathname === "/networth" ||
    pathname === "/recurring" ||
    pathname === "/calendar" ||
    pathname === "/savings" ||
    pathname === "/fixed-deposits" ||
    pathname === "/investments" ||
    pathname === "/investment-ledger" ||
    pathname === "/liabilities" ||
    pathname === "/documents" ||
    pathname === "/data" ||
    pathname === "/reconciliation" ||
    pathname === "/voice-background"
  ) {
    return "/finance-more";
  }
  return "/(tabs)/home";
}

/**
 * Registers a single scoped Android hardware BackHandler listener only while
 * `enabled` is true. Use only for transient non-Modal overlays (e.g., selection
 * mode or app-lock guard) so Expo Router's single root back handler remains intact.
 */
export function useBackHandler(enabled: boolean, onBack: () => boolean): void {
  const handlerRef = useRef(onBack);
  handlerRef.current = onBack;

  useEffect(() => {
    if (Platform.OS !== "android" || !enabled) return;
    const subscription = BackHandler.addEventListener("hardwareBackPress", () =>
      handlerRef.current()
    );
    return () => subscription.remove();
  }, [enabled]);
}
