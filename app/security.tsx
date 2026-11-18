import { useEffect, useMemo, useState } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ThemeColors, useTheme } from "@/constants/theme";
import { getSecurityPrefs, setSecurityPrefs } from "@/lib/session";
import { useFinanceStore } from "@/lib/store";

export default function Security() {
  const { colors, isLight } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors, isLight]);
  const insets = useSafeAreaInsets();
  const hideBalances = useFinanceStore((st) => st.hideBalances);
  const setHideBalances = useFinanceStore((st) => st.setHideBalances);

  const [prefs, setPrefs] = useState({
    privacyMode: hideBalances,
  });

  useEffect(() => {
    void getSecurityPrefs().then((saved) => {
      setPrefs({ privacyMode: saved.privacyMode || hideBalances });
    });
  }, [hideBalances]);

  const update = async (patch: { privacyMode?: boolean }) => {
    const next = await setSecurityPrefs(patch);
    setPrefs(next);
    if (typeof next.privacyMode === "boolean") {
      setHideBalances(next.privacyMode);
    }
  };

  return (
    <ScrollView
      style={s.v}
      contentContainerStyle={[
        s.c,
        {
          paddingTop: Math.max(insets.top, Platform.OS === "web" ? 24 : 16) + 12,
          paddingBottom: Math.max(insets.bottom, 20) + 50,
        },
      ]}
    >
      <View style={s.head}>
        <Pressable
          style={s.backBtn}
          hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
          onPress={() => {
            if (router.canGoBack()) {
              router.back();
            } else {
              router.replace("/(tabs)/home");
            }
          }}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Ionicons name="arrow-back" size={20} color={colors.text} />
        </Pressable>
        <View style={s.headerIcon}>
          <Ionicons
            name="shield-checkmark-outline"
            size={24}
            color={colors.primary}
          />
        </View>
      </View>

      <Text style={s.t}>Security & Privacy</Text>

      <Text style={s.p}>
        Choose how private balances appear. Any phone-level app lock is managed
        in your device settings.
      </Text>

      <View style={s.card}>
        <View style={s.cardTop}>
          <View style={s.icon}>
            <Ionicons name="eye-off-outline" size={21} color={colors.primary} />
          </View>

          <View style={{ flex: 1 }}>
            <Text style={s.name}>Privacy mode</Text>
            <Text style={s.desc}>
              Hide sensitive financial values from normal screens.
            </Text>
          </View>

          <Switch
            value={prefs.privacyMode}
            onValueChange={(v) => void update({ privacyMode: v })}
            accessibilityLabel="Hide sensitive financial balances"
          />
        </View>
      </View>

      <View style={s.card}>
        <View style={s.icon}>
          <Ionicons
            name="lock-closed-outline"
            size={21}
            color={colors.primary}
          />
        </View>

        <Text style={s.name}>Encrypted local storage</Text>

        <Text style={s.desc}>
          Local ledger snapshots are protected with authenticated encryption and
          device-managed keys when supported.
        </Text>
      </View>

      <View style={s.card}>
        <View style={s.icon}>
          <Ionicons
            name="shield-checkmark-outline"
            size={21}
            color={colors.primary}
          />
        </View>

        <Text style={s.name}>Credential safety</Text>

        <Text style={s.desc}>
          Finance OS never stores bank passwords, UPI PINs, CVVs, or OTPs.
        </Text>
      </View>
    </ScrollView>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    v: {
      flex: 1,
      backgroundColor: colors.background,
    },
    c: {
      padding: 20,
      maxWidth: 800,
      width: "100%",
      alignSelf: "center",
    },
    head: {
      flexDirection: "row",
      alignItems: "center",
      gap: 14,
      marginBottom: 8,
    },
    backBtn: {
      width: 42,
      height: 42,
      borderRadius: 14,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: "center",
      justifyContent: "center",
    },
    headerIcon: {
      width: 48,
      height: 48,
      borderRadius: 16,
      backgroundColor: colors.lightBlue,
      alignItems: "center",
      justifyContent: "center",
    },
    t: {
      fontSize: 30,
      fontWeight: "900",
      color: colors.text,
      marginTop: 15,
    },
    p: {
      fontSize: 13,
      lineHeight: 19,
      color: colors.secondary,
      marginTop: 5,
      marginBottom: 18,
    },
    card: {
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 18,
      padding: 16,
      marginBottom: 10,
    },
    cardTop: {
      flexDirection: "row",
      alignItems: "center",
    },
    icon: {
      width: 42,
      height: 42,
      borderRadius: 13,
      backgroundColor: colors.lightBlue,
      alignItems: "center",
      justifyContent: "center",
      marginRight: 12,
    },
    name: {
      fontSize: 14,
      fontWeight: "800",
      color: colors.text,
    },
    desc: {
      fontSize: 11,
      lineHeight: 16,
      color: colors.secondary,
      marginTop: 4,
    },
  });
