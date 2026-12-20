import { logger } from "@/lib/logger";
import { Stack, router, usePathname } from "expo-router";
import * as Linking from "expo-linking";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, AppState, BackHandler, Platform, Pressable, Text, TextInput, View, StyleSheet, StatusBar } from "react-native";
import { useFonts } from "expo-font";
import Ionicons from "@expo/vector-icons/Ionicons";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import FontAwesome from "@expo/vector-icons/FontAwesome";
import Feather from "@expo/vector-icons/Feather";

import { getActiveUserId, useFinanceStore } from "@/lib/store";
import { supabase } from "@/lib/supabase";
import { colors, useTheme } from "@/constants/theme";

import { getSecurityPrefs } from "@/lib/session";

import { subscribeToFinanceChanges } from "@/lib/realtime";
import { registerFinanceBackgroundTask } from "@/lib/background";
import { withTimeout } from "@/lib/asyncTimeout";
import { processCapturedFinanceMessages } from "@/lib/smsAutoSync";
import { LogoReveal } from "@/components/LogoReveal";
import { OnboardingModal } from "@/components/OnboardingModal";
import * as LocalAuthentication from "expo-local-authentication";
import { getAppLockEnabled, setAppLockEnabled, subscribeToAppLock } from "@/lib/appLock";
import { hasAppPin, verifyAppPin } from "@/lib/pinLock";
import { getHiddenPagePaths, isPageHidden } from "@/lib/pageVisibility";
import { getStartupPermissionPromptState, subscribeToMessageCaptureSetup } from "@/lib/firstRunSetup";
import { resolveBackFallbackRoute, useBackHandler } from "@/lib/navigationBack";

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
  const [pinConfigured, setPinConfigured] = useState(false);
  const [pinEntry, setPinEntry] = useState("");
  const [lockError, setLockError] = useState("");
  const [unlocking, setUnlocking] = useState(false);
  const [lockViewMode, setLockViewMode] = useState<"biometric" | "pin">("biometric");
  const [deviceHasLock, setDeviceHasLock] = useState(true);
  const [lockWakeTick, setLockWakeTick] = useState(0);
  const [tourPermissionReady, setTourPermissionReady] = useState(Platform.OS !== "android");
  const authInFlight = useRef(false);
  const authSeqRef = useRef(0);
  const appLockedRef = useRef(appLocked);
  const autoPromptedRef = useRef(false);
  const recentlySignedInRef = useRef(false);
  const previousPath = useRef(pathname);
  const isAuthPath = pathname === "/auth" || pathname.startsWith("/auth/");
  const lockOverlayActive = appLockReady && appLockEnabled && appLocked && !isAuthPath;

  useBackHandler(Platform.OS === "android", () => {
    if (lockOverlayActive) {
      BackHandler.exitApp();
      return true;
    }
    if (router.canGoBack()) {
      return false;
    }
    const fallbackRoute = resolveBackFallbackRoute(pathname);
    if (fallbackRoute) {
      router.replace(fallbackRoute as any);
      return true;
    }
    return false;
  });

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
      void getStartupPermissionPromptState().then((state) => {
        if (active) setTourPermissionReady(!state.shouldShow);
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
    const detectBiometricAvailability = async (): Promise<boolean> => {
      if (Platform.OS === "web") return false;
      const [hasHardware, enrolledLevel] = await Promise.all([
        LocalAuthentication.hasHardwareAsync().catch(() => false),
        LocalAuthentication.getEnrolledLevelAsync().catch(() => LocalAuthentication.SecurityLevel.NONE),
      ]);
      return Boolean(hasHardware && enrolledLevel !== LocalAuthentication.SecurityLevel.NONE);
    };

    void Promise.all([getAppLockEnabled(), hasAppPin(), detectBiometricAvailability()]).then(
      ([enabled, pinExists, bioAvailable]) => {
        if (!active) return;
        setDeviceHasLock(bioAvailable);
        setPinConfigured(pinExists);

        // Guard against impossible lock deadlock (no PIN and no working biometric/screen lock)
        if ((enabled || false) && !pinExists && !bioAvailable) {
          void setAppLockEnabled(false).catch(() => {});
          setAppLockEnabledState(false);
          setAppLocked(false);
          setAppLockReady(true);
          return;
        }

        const effectiveLock = enabled || pinExists;
        setAppLockEnabledState(effectiveLock);
        setLockViewMode(bioAvailable ? "biometric" : "pin");
        setAppLocked(effectiveLock && !(pathname === "/auth" || pathname.startsWith("/auth/")));
        setAppLockReady(true);
      }
    );

    const unsubscribe = subscribeToAppLock((enabled) => {
      void Promise.all([hasAppPin(), detectBiometricAvailability()]).then(([pinExists, bioAvailable]) => {
        setDeviceHasLock(bioAvailable);
        setPinConfigured(pinExists);
        if (enabled && !pinExists && !bioAvailable) {
          void setAppLockEnabled(false).catch(() => {});
          setAppLockEnabledState(false);
          setAppLocked(false);
          setLockError("");
          return;
        }
        const effectiveLock = enabled || pinExists;
        setAppLockEnabledState(effectiveLock);
        setLockViewMode(bioAvailable ? "biometric" : "pin");
        if (!effectiveLock) {
          setAppLocked(false);
          setLockError("");
        }
      });
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    appLockedRef.current = appLocked;
    if (!appLocked) {
      autoPromptedRef.current = false;
    }
  }, [appLocked]);

  useEffect(() => {
    if (!appLockEnabled) return;
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "background" && !authInFlight.current) {
        if (!appLockedRef.current) {
          setLockError("");
          setPinEntry("");
          setLockViewMode(deviceHasLock ? "biometric" : pinConfigured ? "pin" : "biometric");
        }
        autoPromptedRef.current = false;
        setAppLocked(true);
      } else if (state === "active" && appLockedRef.current && !authInFlight.current) {
        setLockWakeTick((t) => t + 1);
      }
    });
    return () => subscription.remove();
  }, [appLockEnabled, deviceHasLock, pinConfigured]);

  useEffect(() => {
    const wasAuthPath = previousPath.current === "/auth" || previousPath.current.startsWith("/auth/");
    previousPath.current = pathname;
    if (isAuthPath) {
      setAppLocked(false);
      return;
    }
    if (wasAuthPath && appLockEnabled && !recentlySignedInRef.current) {
      autoPromptedRef.current = false;
      setAppLocked(true);
    }
  }, [appLockEnabled, isAuthPath, pathname]);

  const triggerBiometricUnlock = useCallback(async (manual = false) => {
    if (!appLockReady || !appLockEnabled || !appLocked || isAuthPath || !sessionChecked) return;
    if (!manual && authInFlight.current) return;

    const requestId = ++authSeqRef.current;
    if (manual) {
      await LocalAuthentication.cancelAuthenticate().catch(() => {});
      authInFlight.current = false;
    }
    if (requestId !== authSeqRef.current) return;

    authInFlight.current = true;
    setLockViewMode("biometric");
    setUnlocking(true);
    setLockError("");

    try {
      const [hasHardware, enrolledLevel] = await Promise.all([
        LocalAuthentication.hasHardwareAsync().catch(() => false),
        LocalAuthentication.getEnrolledLevelAsync().catch(() => LocalAuthentication.SecurityLevel.NONE),
      ]);
      if (requestId !== authSeqRef.current) return;

      const available = hasHardware || enrolledLevel !== LocalAuthentication.SecurityLevel.NONE;
      setDeviceHasLock(available);

      if (!available) {
        if (pinConfigured) {
          setLockViewMode("pin");
          setLockError("");
        } else {
          setLockError("No phone fingerprint or screen lock is set up on this device.");
        }
        return;
      }

      const result = await withTimeout(
        LocalAuthentication.authenticateAsync({
          promptMessage: "Unlock FinanceOS",
          cancelLabel: pinConfigured ? "Use App PIN" : "Cancel",
          fallbackLabel: "Use phone lock",
          disableDeviceFallback: false,
          requireConfirmation: false,
        }),
        45000,
        "Biometric unlock timed out"
      );

      if (requestId !== authSeqRef.current) return;
      if (result.success) {
        setPinEntry("");
        setAppLocked(false);
        setLockError("");
        setLockViewMode("biometric");
        return;
      }

      if (pinConfigured) {
        setLockViewMode("pin");
        if (result.error === "lockout") {
          setLockError("Too many biometric attempts. Enter your FinanceOS PIN.");
        } else {
          setLockError("");
        }
        return;
      }

      if (result.error === "not_enrolled") {
        setLockError("Set up a phone fingerprint or screen lock in Android Settings.");
      } else if (result.error === "lockout") {
        setLockError("Too many biometric attempts. Unlock using your phone screen lock.");
      } else if (result.error === "user_cancel" || result.error === "system_cancel" || result.error === "app_cancel") {
        setLockError("Unlock canceled. Tap Unlock FinanceOS when ready.");
      } else {
        setLockError("Could not verify phone lock. Tap Unlock FinanceOS to try again.");
      }
    } catch (err: any) {
      if (requestId !== authSeqRef.current) return;
      const isTimeout = typeof err?.message === "string" && err.message.includes("timed out");
      if (isTimeout) {
        await LocalAuthentication.cancelAuthenticate().catch(() => {});
      }
      if (pinConfigured) {
        setLockViewMode("pin");
        setLockError("");
      } else if (isTimeout) {
        setLockError("Phone unlock prompt did not appear in time. Tap Unlock FinanceOS.");
      } else {
        setLockError("Could not open the phone unlock prompt. Tap Unlock FinanceOS.");
      }
    } finally {
      if (requestId === authSeqRef.current) {
        authInFlight.current = false;
        setUnlocking(false);
      }
    }
  }, [appLockEnabled, appLockReady, appLocked, isAuthPath, pinConfigured, sessionChecked]);

  const handlePinUnlock = useCallback(() => {
    void verifyAppPin(pinEntry).then((res) => {
      if (res.valid) {
        authSeqRef.current += 1;
        authInFlight.current = false;
        setUnlocking(false);
        setPinEntry("");
        setAppLocked(false);
        setLockError("");
        setLockViewMode("biometric");
        void LocalAuthentication.cancelAuthenticate().catch(() => {});
      } else {
        setPinEntry("");
        setLockError(res.message);
      }
    });
  }, [pinEntry]);

  useEffect(() => {
    if (!appLockReady || !appLockEnabled || !appLocked || isAuthPath || !sessionChecked) return;
    if (autoPromptedRef.current || authInFlight.current) return;
    if (lockViewMode === "pin") return;
    autoPromptedRef.current = true;
    const timer = setTimeout(() => {
      void triggerBiometricUnlock(false);
    }, 220);
    return () => clearTimeout(timer);
  }, [appLockEnabled, appLockReady, appLocked, isAuthPath, lockViewMode, lockWakeTick, sessionChecked, triggerBiometricUnlock]);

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

    const recentlySignedInTimerRef: { current: ReturnType<typeof setTimeout> | null } = { current: null };

    const handleDeepLinkUrl = async (url: string | null) => {
      if (!url || !supabase || !mounted) return;
      try {
        const hashPart = url.includes("#") ? url.split("#")[1] : "";
        const queryPart = url.includes("?") ? url.split("?")[1].split("#")[0] : "";
        const params = new URLSearchParams(queryPart);
        const hashParams = new URLSearchParams(hashPart);
        const code = params.get("code") || hashParams.get("code");
        const accessToken = hashParams.get("access_token") || params.get("access_token");
        const refreshToken = hashParams.get("refresh_token") || params.get("refresh_token");
        const flowType = hashParams.get("type") || params.get("type");

        if (code) {
          await supabase.auth.exchangeCodeForSession(code).catch(() => {});
        } else if (accessToken && refreshToken) {
          await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken,
          }).catch(() => {});
        }

        if (flowType === "recovery" || url.includes("reset-password")) {
          router.replace({
            pathname: "/auth/reset-password",
            params: {
              ...(code ? { code } : {}),
              ...(accessToken ? { access_token: accessToken } : {}),
              ...(refreshToken ? { refresh_token: refreshToken } : {}),
            },
          });
        }
      } catch {
        // Non-fatal deep link handling
      }
    };

    void Linking.getInitialURL().then((url) => handleDeepLinkUrl(url)).catch(() => {});
    const urlSub = Linking.addEventListener("url", (event) => {
      void handleDeepLinkUrl(event.url);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, nextSession) => {
      if (!mounted) return;
      if (event === "INITIAL_SESSION") return;

      const nextSignedIn = !!nextSession;
      setSignedIn(nextSignedIn);

      if (event === "SIGNED_OUT" || !nextSignedIn) {
        recentlySignedInRef.current = false;
        useFinanceStore.getState().clearUserData();
        router.replace("/auth");
      } else if (nextSession?.user?.id) {
        if (event === "SIGNED_IN") {
          recentlySignedInRef.current = true;
          if (!appLockedRef.current || previousPath.current.startsWith("/auth")) {
            setAppLocked(false);
          }
          if (recentlySignedInTimerRef.current) clearTimeout(recentlySignedInTimerRef.current);
          recentlySignedInTimerRef.current = setTimeout(() => {
            recentlySignedInRef.current = false;
          }, 4000);
        }
        const uid = nextSession.user.id;
        if (getActiveUserId() !== uid || !useFinanceStore.getState().hydrated) {
          await useFinanceStore.getState().hydrate(uid);
          void useFinanceStore.getState().refreshTransactions();
        }
      }
    });

    return () => {
      mounted = false;
      if (recentlySignedInTimerRef.current) clearTimeout(recentlySignedInTimerRef.current);
      urlSub.remove();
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

    } catch(_error) {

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
      .catch((_error) => {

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

  const { colors: activeColors, isLight } = useTheme();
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
    const showPinView = pinConfigured && lockViewMode === "pin";
    return (
      <View style={[layoutStyles.lockScreen, { backgroundColor: activeColors.background }]}>
        <StatusBar barStyle={isLight ? "dark-content" : "light-content"} backgroundColor={activeColors.background} />
        <View style={[layoutStyles.lockIcon, { backgroundColor: activeColors.card, borderColor: activeColors.border }]}>
          <Ionicons name={showPinView ? "keypad-outline" : "finger-print"} size={30} color={activeColors.primary} />
        </View>
        <Text style={[layoutStyles.lockTitle, { color: activeColors.text }]}>Unlock FinanceOS</Text>
        <Text style={[layoutStyles.lockBody, { color: activeColors.secondary }]}>
          {showPinView
            ? "Enter your FinanceOS App PIN to continue."
            : "Verify with your fingerprint, face, or phone screen lock."}
        </Text>
        {!!lockError && <Text style={[layoutStyles.lockError, { color: activeColors.rose }]}>{lockError}</Text>}
        {showPinView ? (
          <View style={{ width: 240, alignItems: "center", gap: 12 }}>
            <TextInput
              style={[
                layoutStyles.pinInput,
                {
                  width: "100%",
                  color: activeColors.text,
                  backgroundColor: activeColors.card,
                  borderColor: activeColors.border,
                },
              ]}
              value={pinEntry}
              onChangeText={setPinEntry}
              placeholder="Enter App PIN"
              placeholderTextColor={activeColors.muted}
              secureTextEntry
              keyboardType="numeric"
              returnKeyType="done"
              autoFocus
              onSubmitEditing={handlePinUnlock}
              maxLength={8}
            />
            <Pressable
              style={[layoutStyles.startupRetryButton, { width: "100%", backgroundColor: activeColors.primary }]}
              accessibilityRole="button"
              accessibilityLabel="Unlock FinanceOS with PIN"
              onPress={handlePinUnlock}
            >
              <Text style={[layoutStyles.startupRetryText, { color: activeColors.onPrimary }]}>Unlock</Text>
            </Pressable>
            {deviceHasLock && (
              <Pressable
                style={{ paddingVertical: 8, paddingHorizontal: 12 }}
                accessibilityRole="button"
                accessibilityLabel="Use fingerprint or screen lock"
                onPress={() => {
                  void triggerBiometricUnlock(true);
                }}
              >
                <Text style={{ color: activeColors.primary, fontSize: 13, fontWeight: "700" }}>
                  Use Fingerprint / Screen Lock
                </Text>
              </Pressable>
            )}
          </View>
        ) : (
          <View style={{ width: 240, alignItems: "center", gap: 12 }}>
            <Pressable
              style={[layoutStyles.startupRetryButton, { width: "100%", backgroundColor: activeColors.primary }]}
              accessibilityRole="button"
              accessibilityLabel="Unlock FinanceOS"
              onPress={() => {
                void triggerBiometricUnlock(true);
              }}
            >
              <Text style={[layoutStyles.startupRetryText, { color: activeColors.onPrimary }]}>
                {unlocking ? "Verifying..." : "Unlock FinanceOS"}
              </Text>
            </Pressable>
            {pinConfigured && (
              <Pressable
                style={{ paddingVertical: 8, paddingHorizontal: 12 }}
                accessibilityRole="button"
                accessibilityLabel="Use App PIN instead"
                onPress={() => {
                  authSeqRef.current += 1;
                  authInFlight.current = false;
                  setUnlocking(false);
                  setLockError("");
                  setLockViewMode("pin");
                  void LocalAuthentication.cancelAuthenticate().catch(() => {});
                }}
              >
                <Text style={{ color: activeColors.primary, fontSize: 13, fontWeight: "700" }}>
                  Use App PIN instead
                </Text>
              </Pressable>
            )}
          </View>
        )}
      </View>
    );
  }

  return (
    <SafeAreaProvider>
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
  pinInput: {
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 16,
    fontWeight: "800",
    textAlign: "center",
    letterSpacing: 4,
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
