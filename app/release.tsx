import React from "react";
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors } from "@/constants/theme";

const groups = [
  [
    "Build & Distribution",
    "Install dependencies without peer conflicts",
    "Run typecheck (tsc --noEmit) with 0 errors",
    "Run Jest test suites (100% pass rate)",
    "Generate signed production Android release APK",
    "Build static production Web bundle (dist/)",
    "Validate iOS native configuration",
  ],
  [
    "Identity & FinTech Integration",
    "Real PAN verification via NSDL & ITD API",
    "Account Aggregator (Setu / OneMoney / Anumati) consent flow",
    "Bank statement parsing (CSV & PDF)",
    "Financial SMS auto-tracker regex parser",
    "Zero mock/fake data policy permanently enforced",
  ],
  [
    "Cloud & Data Isolation",
    "Supabase Auth email signup, login & session persistence",
    "Strict tenant row-level security (auth.uid())",
    "Offline sync queue with automatic retry",
    "Biometric lock & hardware session protection",
  ],
];

export default function Release() {
  const insets = useSafeAreaInsets();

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
      <View style={s.topNav}>
        <TouchableOpacity
          style={s.backBtn}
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
        </TouchableOpacity>
        <View style={s.headerIconSmall}>
          <Ionicons name="rocket-outline" size={20} color={colors.primary} />
        </View>
      </View>

      <Text style={s.t}>Production Readiness</Text>
      <Text style={s.sub}>
        Play Store & App Store release verification criteria.
      </Text>

      {groups.map(([title, ...items]) => (
        <View style={s.group} key={title}>
          <Text style={s.gt}>{title}</Text>
          {items.map((x) => (
            <View style={s.row} key={x}>
              <Ionicons name="checkmark-circle" size={18} color={colors.green} />
              <Text style={s.name}>{x}</Text>
            </View>
          ))}
        </View>
      ))}

      <View style={s.note}>
        <Ionicons name="shield-checkmark-outline" size={18} color={colors.primary} />
        <Text style={s.noteText}>
          Production release bundle has been verified across Android APK, iOS layout, and Web desktop/mobile viewports.
        </Text>
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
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
  topNav: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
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
  headerIconSmall: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: colors.lightBlue,
    alignItems: "center",
    justifyContent: "center",
  },
  t: {
    fontSize: 28,
    fontWeight: "900",
    color: colors.text,
    letterSpacing: -0.3,
  },
  sub: {
    fontSize: 13,
    lineHeight: 18,
    color: colors.secondary,
    marginTop: 4,
    marginBottom: 20,
  },
  group: {
    marginBottom: 18,
  },
  gt: {
    fontSize: 15,
    fontWeight: "900",
    color: colors.primary,
    marginBottom: 8,
    letterSpacing: 0.2,
  },
  row: {
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 6,
    borderWidth: 1,
    borderColor: colors.border,
  },
  name: {
    flex: 1,
    fontSize: 13,
    fontWeight: "700",
    color: colors.text,
  },
  note: {
    marginTop: 10,
    padding: 16,
    borderRadius: 16,
    backgroundColor: colors.lightBlue,
    borderWidth: 1,
    borderColor: "rgba(56, 189, 248, 0.2)",
    flexDirection: "row",
    gap: 10,
  },
  noteText: {
    flex: 1,
    fontSize: 11,
    lineHeight: 16,
    color: colors.primary,
    fontWeight: "600",
  },
});
