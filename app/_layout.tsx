import { logger } from "@/lib/logger";
import { Stack, router, usePathname } from "expo-router";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useEffect, useState } from "react";
import { ActivityIndicator, Platform, View, StyleSheet, StatusBar } from "react-native";
import { useFonts } from "expo-font";
import Ionicons from "@expo/vector-icons/Ionicons";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import FontAwesome from "@expo/vector-icons/FontAwesome";
import Feather from "@expo/vector-icons/Feather";

import { useFinanceStore } from "@/lib/store";
import { supabase } from "@/lib/supabase";
import { colors, useTheme } from "@/constants/theme";
import { getSecurityPrefs } from "@/lib/session";
import { subscribeToFinanceChanges } from "@/lib/realtime";
import { registerFinanceBackgroundTask } from "@/lib/background";
import { installWebAlertPolyfill } from "@/lib/webAlertPolyfill";
import { WebAlertHost } from "@/components/WebAlertHost";

installWebAlertPolyfill();

export default function RootLayout() {
  logger.info("FINANCE ROOT LAYOUT FUNCTION ENTERED");

  const [fontsLoaded, fontError] = useFonts({
    ...Ionicons.font,
    ...MaterialIcons.font,
    ...MaterialCommunityIcons.font,
    ...FontAwesome.font,
    ...Feather.font,
  });

  const hydrate = useFinanceStore((s) => s.hydrate);
  const pathname = usePathname();

  const [fontTimedOut, setFontTimedOut] = useState(false);
  const [sessionChecked, setSessionChecked] = useState(false);
  const [signedIn, setSignedIn] = useState(false);

  const fontsReady = fontsLoaded || !!fontError || fontTimedOut;

  // Never let a stalled/offline font load leave the app on a blank screen.
  useEffect(() => {
    if (fontsLoaded || fontError) return;
    const timer = setTimeout(() => setFontTimedOut(true), 2500);
    return () => clearTimeout(timer);
  }, [fontsLoaded, fontError]);

  useEffect(() => {
    logger.info("FINANCE ROUTE PATHNAME");
  }, [pathname]);

  /*
   * Hydrate local Finance OS data once.
   */
  useEffect(() => {
    void hydrate()
      .then(() => {
        void useFinanceStore.getState().refreshTransactions();
      })
      .catch(() => {
        logger.error("STARTUP HYDRATE FAILED");
      });
  }, [hydrate]);

  // Sync security preferences and remove retired in-app lock preference from older installs.
  useEffect(() => {
    void getSecurityPrefs().then((prefs) => {
      if (prefs.privacyMode) {
        useFinanceStore.getState().setHideBalances(true);
      }
    });
  }, []);

  /*
   * Supabase authentication state and user data isolation.
   */
  useEffect(() => {
    let mounted = true;

    const checkSession = async () => {
      if (!supabase) {
        if (mounted) {
          setSignedIn(false);
          setSessionChecked(true);
        }
        await hydrate();
        return;
      }

      try {
        const { data, error } = await supabase.auth.getSession();
        if (error) {
          logger.warn("AUTH SESSION CHECK FAILED");
        }

        if (!mounted) return;

        if (data?.session?.user?.id) {
          setSignedIn(true);
          await hydrate(data.session.user.id);
          void useFinanceStore.getState().refreshTransactions();
        } else {
          setSignedIn(false);
          await hydrate();
        }
      } catch {
        logger.warn("AUTH BOOTSTRAP FAILED");
      } finally {
        if (mounted) setSessionChecked(true);
      }
    };

    void checkSession();

    if (!supabase) {
      return () => {
        mounted = false;
      };
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, nextSession) => {
      if (!mounted) return;

      const nextSignedIn = !!nextSession;
      setSignedIn(nextSignedIn);

      if (event === "SIGNED_OUT" || !nextSignedIn) {
        useFinanceStore.getState().clearUserData();
        if (pathname !== "/auth" && !pathname.startsWith("/auth/")) {
          router.replace("/auth");
        }
      } else if (nextSession?.user?.id) {
        await useFinanceStore.getState().hydrate(nextSession.user.id);
        void useFinanceStore.getState().refreshTransactions();
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  /*
   * Background finance automation.
   *
   * Registration is intentionally isolated from the rest of
   * startup. A background-task/native registration failure must
   * never prevent Finance OS from opening normally.
   */
  useEffect(() => {
    if (Platform.OS === "web") {
      return;
    }

    logger.info("FINANCE ROOT BACKGROUND EFFECT ENTERED");

    let active = true;

    logger.info("FINANCE ROOT BACKGROUND BEFORE REGISTER");
    logger.info("FINANCE ROOT BEFORE REGISTER INVOCATION");

    let registrationPromise;

    try {
      registrationPromise = registerFinanceBackgroundTask();
      logger.info("FINANCE ROOT REGISTER INVOCATION RETURNED");
    } catch {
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
      .catch(() => {
        logger.error("FINANCE ROOT REGISTER PROMISE REJECTED");
        if (!active) return;
        logger.warn("FINANCE BACKGROUND STARTUP FAILED");
      });

    return () => {
      active = false;
    };
  }, []);

  /*
   * Realtime finance changes (subscribe only when signed in with Supabase).
   */
  useEffect(() => {
    if (!signedIn || !supabase) return;
    const unsubscribe = subscribeToFinanceChanges();
    return unsubscribe;
  }, [signedIn]);

  /* Authentication routing. Device app locking is managed by the phone. */
  useEffect(() => {
    if (!sessionChecked || !fontsReady) {
      return;
    }

    /*
     * Auth screens are always accessible without a session.
     */
    if (pathname === "/auth" || pathname.startsWith("/auth/")) {
      return;
    }

    /*
     * Development mode:
     * no Supabase configured means local-only Finance OS.
     */
    if (!supabase) {
      setSignedIn(true);
      return;
    }

    /*
     * Real Supabase configuration requires a session.
     */
    if (supabase && !signedIn) {
      router.replace("/auth");
    }
  }, [pathname, sessionChecked, signedIn, fontsReady]);

  const { colors: activeColors, effectiveTheme, isLight } = useTheme();
  const outerBg = isLight ? "#E2E8F0" : "#05070B";
  const innerBg = activeColors.background;
  const innerBorder = isLight ? "rgba(15, 23, 42, 0.12)" : "rgba(255, 255, 255, 0.08)";

  const bootReady = sessionChecked && fontsReady;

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
          {!bootReady ? (
            <View
              style={[
                StyleSheet.absoluteFillObject,
                {
                  backgroundColor: innerBg,
                  alignItems: "center",
                  justifyContent: "center",
                  zIndex: 999,
                },
              ]}
            >
              <ActivityIndicator size="large" color={activeColors.primary} />
            </View>
          ) : null}
        </View>
      </View>
      <WebAlertHost />
    </SafeAreaProvider>
  );
}

const layoutStyles = StyleSheet.create({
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
