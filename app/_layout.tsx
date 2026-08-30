import { Stack, router, usePathname } from "expo-router";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useEffect, useState } from "react";

import { useFinanceStore } from "@/lib/store";
import { supabase } from "@/lib/supabase";

import {
  getSecurityPrefs,
  isFinanceOSUnlocked,
  setFinanceOSUnlocked,
} from "@/lib/session";

import { subscribeToFinanceChanges } from "@/lib/realtime";
import { registerFinanceBackgroundTask } from "@/lib/background";

export default function RootLayout() {

  console.log(
    "FINANCE ROOT LAYOUT FUNCTION ENTERED"
  );

  const hydrate = useFinanceStore((s) => s.hydrate);
  const pathname = usePathname();

  const [checking, setChecking] = useState(true);
  const [sessionChecked, setSessionChecked] = useState(false);
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    console.log("FINANCE ROUTE PATHNAME", pathname);
  }, [pathname]);

  /*
   * Hydrate local Finance OS data once.
   */
  useEffect(() => {
    void hydrate()
      .then(() => {
        void useFinanceStore.getState().refreshTransactions();
      })
      .catch((error) => {
        console.error("STARTUP HYDRATE FAILED", error);
      });
  }, [hydrate]);

  /*
   * Supabase authentication state.
   */
  useEffect(() => {
    let mounted = true;

    const checkSession = async () => {
      if (!supabase) {
        if (mounted) {
          setSignedIn(false);
          setSessionChecked(true);
        }
        return;
      }

      const { data, error } = await supabase.auth.getSession();

      if (error) {
        console.warn("AUTH SESSION CHECK FAILED", error);
      }

      if (!mounted) return;

      setSignedIn(!!data.session);
      setSessionChecked(true);
    };

    void checkSession();

    if (!supabase) {
      return () => {
        mounted = false;
      };
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return;

      const nextSignedIn = !!nextSession;

      setSignedIn(nextSignedIn);

      console.log(
        "FINANCE AUTH STATE",
        nextSignedIn ? "SIGNED_IN" : "SIGNED_OUT"
      );

      if (!nextSignedIn && pathname !== "/auth" && !pathname.startsWith("/auth/")) {
        setFinanceOSUnlocked(false);
        router.replace("/auth");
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

    console.log(
      "FINANCE ROOT BACKGROUND EFFECT ENTERED"
    );

    let active = true;

    console.log(
      "FINANCE ROOT BACKGROUND BEFORE REGISTER"
    );

    console.log(
      "FINANCE ROOT BEFORE REGISTER INVOCATION"
    );

    let registrationPromise;

    try {

      registrationPromise =
        registerFinanceBackgroundTask();

      console.log(
        "FINANCE ROOT REGISTER INVOCATION RETURNED"
      );

    } catch(error) {

      console.error(
        "FINANCE ROOT REGISTER INVOCATION THREW",
        error
      );

      return () => {
        active = false;
      };
    }

    void registrationPromise
      .then(async (registered) => {

        console.log(
          "FINANCE ROOT REGISTER THEN ENTERED",
          registered
        );

        if (!active) {

          console.log(
            "FINANCE ROOT REGISTER THEN INACTIVE"
          );

          return;
        }

        console.log(
          "FINANCE BACKGROUND STARTUP",
          registered ? "REGISTERED" : "NOT REGISTERED"
        );

        console.log(
          "FINANCE ROOT BACKGROUND REGISTER PROMISE RESOLVED",
          registered
        );

        if (registered) {

          console.log(
            "FINANCE ROOT BACKGROUND REGISTERED — AUTO TEST DISABLED"
          );
        }

      })
      .catch((error) => {

        console.error(
          "FINANCE ROOT REGISTER PROMISE REJECTED",
          error
        );
        if (!active) return;

        console.warn(
          "FINANCE BACKGROUND STARTUP FAILED",
          error
        );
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

  /*
   * Authentication + Finance OS security routing.
   */
  useEffect(() => {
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
      setFinanceOSUnlocked(false);
      setChecking(false);

      router.replace("/auth");
      return;
    }

    let active = true;

    const checkSecurity = async () => {
      const prefs = await getSecurityPrefs();

      if (!active) return;

      /*
       * Biometric lock disabled.
       */
      if (!prefs.biometricEnabled) {
        setFinanceOSUnlocked(true);
        setChecking(false);
        return;
      }

      /*
       * Already unlocked during this app session.
       */
      if (isFinanceOSUnlocked()) {
        setChecking(false);
        return;
      }

      /*
       * Finance OS needs its local security lock.
       */
      console.log("FINANCE LOCK CHECK", {
        pathname,
        unlocked: isFinanceOSUnlocked(),
      });

      setFinanceOSUnlocked(false);
      setChecking(false);

      router.replace("/lock");
    };

    void checkSecurity();

    return () => {
      active = false;
    };
  }, [pathname, sessionChecked, signedIn]);

  if (checking || !sessionChecked) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <Stack
        screenOptions={{
          headerShown: false,
          animation: "fade",
        }}
      />
    </SafeAreaProvider>
  );
}
