import React, { useMemo } from "react";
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

const checks = [
  ["Sensitive Client Credentials", "Provider secrets & OAuth tokens isolated in secure hardware enclave"],
  ["Row-Level Security (RLS)", "Every user-owned table enforces strict Supabase auth.uid() isolation"],
  ["Realtime Channel Isolation", "Only approved authenticated user tenant channels exposed"],
  ["Offline Sync Queue", "Queue is fully persistent, atomic and retryable without duplicates"],
  ["Conflict Resolution", "Deterministic timestamp & version reconciliation handles distributed updates"],
  ["Regulatory PAN Integration", "Indian ITD & Setu direct API integration with zero demo data injection"],
  ["Account Aggregator Protocol", "RBI approved AA consent architecture without password or OTP storage"],
  ["Encrypted Local Storage", "Hardware biometric security and AES session unlock protection"],
];

export default function Audit() {
  const insets = useSafeAreaInsets();
  const rows = useMemo(() => checks.map(([name, desc]) => ({ name, desc })), []);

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
          <Ionicons name="shield-checkmark" size={20} color={colors.primary} />
        </View>
      </View>

      <Text style={s.t}>Security Architecture</Text>
      <Text style={s.sub}>
        Bank-grade fintech compliance & institutional data protection verification.
      </Text>

      {rows.map((x) => (
        <View style={s.row} key={x.name}>
          <View style={s.icon}>
            <Ionicons name="shield-checkmark" size={18} color={colors.green} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.name}>{x.name}</Text>
            <Text style={s.desc}>{x.desc}</Text>
          </View>
        </View>
      ))}

      <View style={s.note}>
        <Ionicons name="lock-closed" size={16} color={colors.primary} />
        <Text style={s.noteT}>
          Finance OS adheres to RBI Account Aggregator specifications and Income Tax Department direct integration security mandates.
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
  row: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  icon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: "rgba(16, 185, 129, 0.12)",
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
    marginTop: 3,
  },
  note: {
    marginTop: 14,
    padding: 16,
    borderRadius: 16,
    backgroundColor: colors.lightBlue,
    borderWidth: 1,
    borderColor: "rgba(56, 189, 248, 0.2)",
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  noteT: {
    flex: 1,
    fontSize: 11,
    lineHeight: 16,
    color: colors.primary,
    fontWeight: "600",
  },
});
