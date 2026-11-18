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
  { name: "Private data logging", status: "Reviewed in source", tone: "positive", desc: "App logs use static messages and do not include transaction details or account identifiers." },
  { name: "Local data storage", status: "Encrypted at rest", tone: "positive", desc: "Ledger data is stored in authenticated encrypted envelopes (enc:v1:) with hardware-backed key storage and legacy plaintext migration." },
  { name: "User data separation", status: "Scoped in source", tone: "positive", desc: "Local connection, sync, idempotency and cloud ID mapping keys are namespaced by signed-in user." },
  { name: "Database row security", status: "Live check required", tone: "warning", desc: "Migration files define user ownership policies. The deployed Supabase project was not inspected." },
  { name: "Cloud sync", status: "Configuration required", tone: "warning", desc: "Sync code exists, but live authentication, policies and network behavior need project credentials to verify." },
  { name: "Financial data providers", status: "Unavailable", tone: "warning", desc: "No production provider consent connector is configured. Bank account aggregation is not available." },
  { name: "PAN and tax services", status: "Unavailable", tone: "warning", desc: "Direct ITD or PAN verification services are not configured or connected." },
  { name: "App billing", status: "Unavailable", tone: "warning", desc: "No purchase provider is configured; premium purchase and restore actions are disabled." },
  { name: "SMS import", status: "Manual only", tone: "neutral", desc: "SMS is parsed only after a user pastes it or explicitly checks the clipboard. There is no background SMS reader." },
];

export default function Audit() {
  const insets = useSafeAreaInsets();
  const rows = useMemo(() => checks, []);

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
        Source-level review of storage, logging and integrations. Live services and device security need separate verification.
      </Text>

      {rows.map((x) => (
        <View style={s.row} key={x.name}>
          <View style={[s.icon, x.tone === "warning" && s.warningIcon]}>
            <Ionicons name={x.tone === "positive" ? "checkmark-circle" : "alert-circle"} size={18} color={x.tone === "positive" ? colors.green : colors.gold} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.name}>{x.name}</Text>
            <Text style={[s.status, x.tone === "positive" ? s.statusPositive : x.tone === "warning" ? s.statusWarning : s.statusNeutral]}>{x.status}</Text>
            <Text style={s.desc}>{x.desc}</Text>
          </View>
        </View>
      ))}

      <View style={s.note}>
        <Ionicons name="lock-closed" size={16} color={colors.primary} />
        <Text style={s.noteT}>
          This page reports what was verified in the repository. It is not a certification or live security assessment of deployed services.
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
  status: { fontSize: 10, fontWeight: "800", marginTop: 3, textTransform: "uppercase", letterSpacing: 0.3 },
  statusPositive: { color: colors.green },
  statusWarning: { color: colors.gold },
  statusNeutral: { color: colors.secondary },
  warningIcon: { backgroundColor: "rgba(245, 158, 11, 0.12)" },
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
