import { logger } from "@/lib/logger";
import { Stack, router, usePathname } from "expo-router";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, AppState, Platform, Pressable, Text, View, StyleSheet, StatusBar } from "react-native";
import { useFonts } from "expo-font";
import Ionicons from "@expo/vector-icons/Ionicons";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import FontAwesome from "@expo/vector-icons/FontAwesome";
import Feather from "@expo/vector-icons/Feather";

import { useFinanceStore } from "@/lib/store";
import { supabase } from "@/lib/supabase";
import { colors, lightColors, darkColors, resolveEffectiveTheme, useTheme } from "@/constants/theme";

import { getSecurityPrefs } from "@/lib/session";

import { subscribeToFinanceChanges } from "@/lib/realtime";
import { registerFinanceBackgroundTask } from "@/lib/background";
import { withTimeout } from "@/lib/asyncTimeout";
import { processCapturedFinanceMessages } from "@/lib/smsAutoSync";
import { LogoReveal } from "@/components/LogoReveal";
import { OnboardingModal } from "@/components/OnboardingModal";
import * as LocalAuthentication from "expo-local-authentication";
import { getAppLockEnabled, subscribeToAppLock } from "@/lib/appLock";
import { getHiddenPagePaths, isPageHidden } from "@/lib/pageVisibility";
import { hasSeenMessageCaptureSetup, subscribeToMessageCaptureSetup } from "@/lib/firstRunSetup";

export default function RootLayout() {

  logger.info("FINANCE ROOT LAYOUT FUNCTION ENTERED");

  const [fontsLoaded] = useFonts({
    ...Ionicons.font,
    ...MaterialIcons.font,
    ...MaterialCommunityIcons.font,
    ...FontAwesome.font,
    ...Feather.font,
  });

  const hydrate = useFinanceStore((s) => s.hydrate);
  const hasCompletedOnboarding = useFinanceStore((s) => s.hasCompletedOnboarding);
  const pathname = usePathname();

  const [checking, setChecking] = useState(true);
  const [sessionChecked, setSessionChecked] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [fontTimedOut, setFontTimedOut] = useState(false);
  const [startupError, setStartupError] = useState(false);
  const [startupAttempt, setStartupAttempt] = useState(0);
  const [appLockReady, setAppLockReady] = useState(false);
  const [appLockEnabled, setAppLockEnabledState] = useState(false);
  const [appLocked, setAppLocked] = useState(false);
  const [lockError, setLockError] = useState("");
  const [unlockAttempt, setUnlockAttempt] = useState(0);
  const [tourPermissionReady, setTourPermissionReady] = useState(Platform.OS !== "android");
  const authInFlight = useRef(false);
  const previousPath = useRef(pathname);
  const isAuthPath = pathname === "/auth" || pathname.startsWith("/auth/");

  useEffect(() => {
    const timer = setTimeout(() => {
      setFontTimedOut(true);
    }, 1500);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    logger.info("FINANCE ROUTE PATHNAME");
  }, [pathname]);

  useEffect(() => {
    let active = true;
    const refreshTourPermission = () => {
      if (Platform.OS !== "android") {
        setTourPermissionReady(true);
        return;
      }
      void hasSeenMessageCaptureSetup().then((seen) => {
        if (active) setTourPermissionReady(seen);
      });
    };
    refreshTourPermission();
    const unsubscribe = subscribeToMessageCaptureSetup(refreshTourPermission);
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    let active = true;
    void getHiddenPagePaths().then((hiddenPaths) => {
      if (active && isPageHidden(pathname, hiddenPaths)) router.replace("/(tabs)/more");
    });
    return () => { active = false; };
  }, [pathname]);

  // Remove the retired in-app biometric lock preference from older installs.
  useEffect(() => {
    void getSecurityPrefs();
  }, []);

  useEffect(() => {
    let active = true;
    void getAppLockEnabled().then((enabled) => {
      if (!active) return;
      setAppLockEnabledState(enabled);
      setAppLocked(enabled && !(pathname === "/auth" || pathname.startsWith("/auth/")));
      setAppLockReady(true);
    });
    const unsubscribe = subscribeToAppLock((enabled) => {
      setAppLockEnabledState(enabled);
      if (!enabled) {
        setAppLocked(false);
        setLockError("");
      }
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!appLockEnabled) return;
    const subscription = AppState.addEventListener("change", (state) => {
      if (state !== "active") {
        setAppLocked(true);
        setLockError("");
      }
    });
    return () => subscription.remove();
  }, [appLockEnabled]);

  useEffect(() => {
    const wasAuthPath = previousPath.current === "/auth" || previousPath.current.startsWith("/auth/");
    previousPath.current = pathname;
    if (isAuthPath) {
      setAppLocked(false);
      return;
    }
    if (wasAuthPath && appLockEnabled) setAppLocked(true);
  }, [appLockEnabled, isAuthPath, pathname]);

  useEffect(() => {
    if (!appLockReady || !appLockEnabled || !appLocked || isAuthPath || !sessionChecked) return;
    if (authInFlight.current) return;
    let active = true;
    authInFlight.current = true;
    void LocalAuthentication.authenticateAsync({
      promptMessage: "Unlock FinanceOS",
      disableDeviceFallback: false,
      requireConfirmation: false,
    }).then((result) => {
      if (!active) return;
      if (result.success) {
        setAppLocked(false);
        setLockError("");
      } else {
        setLockError("Unlock with your fingerprint, face, or phone screen lock to continue.");
      }
    }).catch(() => {
      if (active) setLockError("Could not open the phone unlock prompt. Tap Try again.");
    }).finally(() => {
      authInFlight.current = false;
    });
    return () => { active = false; };
  }, [appLockEnabled, appLockReady, appLocked, isAuthPath, sessionChecked, unlockAttempt]);

  /*
   * Supabase authentication state and user data isolation.
   */
  useEffect(() => {
    let mounted = true;

    const checkSession = async () => {
      try {
        if (supabase) {
          let sessionResult;
          try {
            sessionResult = await withTimeout(
              supabase.auth.getSession(),
              8000,
              "Authentication startup timed out."
            );
          } catch {
            logger.warn("AUTH SESSION CHECK TIMED OUT OR FAILED");
            if (mounted) setSignedIn(false);
            return;
          }

          if (sessionResult.error) {
            logger.warn("AUTH SESSION CHECK FAILED");
            if (mounted) setSignedIn(false);
            return;
          }

          const userId = sessionResult.data?.session?.user?.id;
          if (!userId) {
            if (mounted) setSignedIn(false);
            return;
          }

          if (mounted) setSignedIn(true);
          await hydrate(userId);
          if (mounted) void useFinanceStore.getState().refreshTransactions();
        } else {
          if (mounted) setSignedIn(false);
          await hydrate();
        }
      } catch {
        logger.error("STARTUP DATA COULD NOT BE OPENED SAFELY");
        if (mounted) setStartupError(true);
      } finally {
        if (mounted) setSessionChecked(true);
      }
    };

    void checkSession();

    if (!supabase) return () => { mounted = false; };

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, nextSession) => {
      if (!mounted) return;
      if (event === "INITIAL_SESSION") return;

      const nextSignedIn = !!nextSession;
      setSignedIn(nextSignedIn);

      if (event === "SIGNED_OUT" || !nextSignedIn) {
        useFinanceStore.getState().clearUserData();
        router.replace("/auth");
      } else if (nextSession?.user?.id) {
        await useFinanceStore.getState().hydrate(nextSession.user.id);
        void useFinanceStore.getState().refreshTransactions();
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [hydrate, startupAttempt]);

  // Run scheduled ledger automations (recurring rules + month-end Savings sweeps) and
  // process new encrypted SMS/notification captures while FinanceOS is open.
  useEffect(() => {
    if (!sessionChecked || startupError || (supabase && !signedIn)) return;
    let active = true;
    let processing = false;
    let automationInFlight = false;

    const runSyncAndAutomations = () => {
      if (!active) return;
      if (!automationInFlight && useFinanceStore.getState().hydrated) {
        automationInFlight = true;
        void useFinanceStore.getState().runAutomations()
          .catch(() => {})
          .finally(() => { automationInFlight = false; });
      }
      if (!processing) {
        processing = true;
        void processCapturedFinanceMessages()
          .catch(() => {})
          .finally(() => { processing = false; });
      }
    };

    runSyncAndAutomations();
    const timer = setInterval(runSyncAndAutomations, 30_000);
    const appState = AppState.addEventListener("change", (state) => {
      if (state === "active") runSyncAndAutomations();
    });

    return () => {
      active = false;
      clearInterval(timer);
      appState.remove();
    };
  }, [sessionChecked, signedIn, startupError]);

  /*
   * Background finance automation.
   *
   * Registration is intentionally isolated from the rest of
   * startup. A background-task/native registration failure must
   * never prevent Finance OS from opening normally.
   */
  useEffect(() => {

    logger.info("FINANCE ROOT BACKGROUND EFFECT ENTERED");

    let active = true;

    logger.info("FINANCE ROOT BACKGROUND BEFORE REGISTER");

    logger.info("FINANCE ROOT BEFORE REGISTER INVOCATION");

    let registrationPromise;

    try {

      registrationPromise =
        registerFinanceBackgroundTask();

      logger.info("FINANCE ROOT REGISTER INVOCATION RETURNED");

    } catch(error) {

      logger.error("FINANCE ROOT REGISTER INVOCATION THREW");

      return () => {
        active = false;
      };
    }

    void registrationPromise
      .then(async (registered) => {

        logger.info("FINANCE ROOT REGISTER THEN ENTERED");

        if (!active) {

          logger.info("FINANCE ROOT REGISTER THEN INACTIVE");

          return;
        }

        logger.info("FINANCE BACKGROUND STARTUP");

        logger.info("FINANCE ROOT BACKGROUND REGISTER PROMISE RESOLVED");

        if (registered) {

          logger.info("FINANCE ROOT BACKGROUND REGISTERED — AUTO TEST DISABLED");
        }

      })
      .catch((error) => {

        logger.error("FINANCE ROOT REGISTER PROMISE REJECTED");
        if (!active) return;

        logger.warn("FINANCE BACKGROUND STARTUP FAILED");
      });

    return () => {
      active = false;
    };
  }, []);

  /*
   * Realtime finance changes.
   */
  useEffect(() => {
    const unsubscribe = subscribeToFinanceChanges();
    return unsubscribe;
  }, []);

  /* Authentication routing. Device app locking is managed by the phone. */
  useEffect(() => {
    if (startupError) {
      setChecking(false);
      return;
    }

    if (!sessionChecked) {
      setChecking(true);
      return;
    }

    /*
     * Auth screens are always accessible without a session.
     */
    if (pathname === "/auth" || pathname.startsWith("/auth/")) {
      setChecking(false);
      return;
    }

    /*
     * Development mode:
     * no Supabase configured means local-only Finance OS.
     */
    if (!supabase) {
      setSignedIn(true);
    }

    /*
     * Real Supabase configuration requires a session.
     */
    if (supabase && !signedIn) {
      setChecking(false);

      router.replace("/auth");
      return;
    }
    setChecking(false);
  }, [pathname, sessionChecked, signedIn, startupError]);

  const { colors: activeColors, effectiveTheme, isLight } = useTheme();
  const outerBg = isLight ? "#E2E8F0" : "#05070B";
  const innerBg = activeColors.background;
  const innerBorder = isLight ? "rgba(15, 23, 42, 0.12)" : "rgba(255, 255, 255, 0.08)";

  if (startupError) {
    return (
      <View style={[layoutStyles.startupScreen, { backgroundColor: activeColors.background }]}>
        <StatusBar barStyle={isLight ? "dark-content" : "light-content"} backgroundColor={activeColors.background} />
        <Text style={[layoutStyles.startupErrorTitle, { color: activeColors.text }]}>Your finance data is protected</Text>
        <Text style={[layoutStyles.startupErrorBody, { color: activeColors.secondary }]}>
          FinanceOS could not safely open your saved records. It left them untouched instead of starting an empty ledger. Try again or restore a backup.
        </Text>
        <Pressable
          style={[layoutStyles.startupRetryButton, { backgroundColor: activeColors.primary }]}
          accessibilityRole="button"
          accessibilityLabel="Retry opening saved finance data"
          onPress={() => {
            setStartupError(false);
            setSessionChecked(false);
            setChecking(true);
            setStartupAttempt((attempt) => attempt + 1);
          }}
        >
          <Text style={layoutStyles.startupRetryText}>Try again</Text>
        </Pressable>
      </View>
    );
  }

  if (checking || !sessionChecked || !appLockReady || (!fontsLoaded && !fontTimedOut)) {
    return (
      <View style={[layoutStyles.startupScreen, { backgroundColor: activeColors.background }]}>
        <StatusBar barStyle={isLight ? "dark-content" : "light-content"} backgroundColor={activeColors.background} />
        <LogoReveal duration={900} />
        <ActivityIndicator color={activeColors.primary} style={layoutStyles.startupSpinner} />
      </View>
    );
  }

  if (appLockEnabled && appLocked && !isAuthPath) {
    return (
      <View style={[layoutStyles.lockScreen, { backgroundColor: activeColors.background }]}>
        <StatusBar barStyle={isLight ? "dark-content" : "light-content"} backgroundColor={activeColors.background} />
        <View style={[layoutStyles.lockIcon, { backgroundColor: activeColors.card, borderColor: activeColors.border }]}>
          <Ionicons name="lock-closed" size={30} color={activeColors.primary} />
        </View>
        <Text style={[layoutStyles.lockTitle, { color: activeColors.text }]}>FinanceOS is locked</Text>
        <Text style={[layoutStyles.lockBody, { color: activeColors.secondary }]}>
          Use your fingerprint, face, or phone screen lock to view your finances.
        </Text>
        {!!lockError && <Text style={[layoutStyles.lockError, { color: activeColors.rose }]}>{lockError}</Text>}
        <Pressable
          style={[layoutStyles.startupRetryButton, { backgroundColor: activeColors.primary }]}
          accessibilityRole="button"
          accessibilityLabel="Unlock FinanceOS"
          onPress={() => {
            setLockError("");
            setUnlockAttempt((attempt) => attempt + 1);
          }}
        >
          <Text style={layoutStyles.startupRetryText}>Unlock FinanceOS</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <SafeAreaProvider key={effectiveTheme}>
      <StatusBar
        barStyle={isLight ? "dark-content" : "light-content"}
        backgroundColor={innerBg}
      />
      <View style={[layoutStyles.rootOuter, { backgroundColor: outerBg }]}>
        <View style={[layoutStyles.rootInner, { backgroundColor: innerBg, borderColor: innerBorder }]}>
          <Stack
            screenOptions={{
              headerShown: false,
              animation: "fade",
              contentStyle: { backgroundColor: innerBg },
            }}
          />
          <OnboardingModal
            visible={
              tourPermissionReady && sessionChecked && !checking && !startupError &&
              !appLocked && !isAuthPath && !hasCompletedOnboarding
            }
          />
        </View>
      </View>
    </SafeAreaProvider>
  );
}

const layoutStyles = StyleSheet.create({
  lockScreen: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 28,
  },
  lockIcon: {
    width: 72,
    height: 72,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    marginBottom: 20,
  },
  lockTitle: {
    fontSize: 23,
    fontWeight: "900",
    textAlign: "center",
    marginBottom: 8,
  },
  lockBody: {
    maxWidth: 330,
    fontSize: 14,
    lineHeight: 21,
    textAlign: "center",
    marginBottom: 20,
  },
  lockError: {
    fontSize: 12,
    lineHeight: 17,
    textAlign: "center",
    marginBottom: 16,
  },
  startupScreen: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 28,
  },
  startupSpinner: {
    marginTop: 18,
  },
  startupErrorTitle: {
    fontSize: 22,
    fontWeight: "800",
    textAlign: "center",
    marginBottom: 12,
  },
  startupErrorBody: {
    fontSize: 15,
    lineHeight: 22,
    textAlign: "center",
    marginBottom: 20,
  },
  startupRetryButton: {
    minHeight: 48,
    minWidth: 140,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 14,
    paddingHorizontal: 20,
  },
  startupRetryText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "800",
  },
  rootOuter: {
    flex: 1,
    backgroundColor: "#05070B",
    width: "100%",
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
  },
  rootInner: {
    flex: 1,
    width: "100%",
    maxWidth: Platform.OS === "web" ? 640 : "100%",
    backgroundColor: colors.background,
    overflow: "hidden",
    ...(Platform.OS === "web"
      ? {
          height: "100%" as any,
          boxShadow: "0 0 60px rgba(0, 0, 0, 0.7)",
          borderLeftWidth: 1,
          borderRightWidth: 1,
          borderColor: "rgba(255, 255, 255, 0.08)",
        }
      : {}),
  },
});
