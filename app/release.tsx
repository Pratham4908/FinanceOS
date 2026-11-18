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
  {
    title: "Local Application",
    items: [
      { name: "Web export", status: "Available", detail: "Expo web export is configured. Build output was reviewed in this audit." },
      { name: "TypeScript, lint and automated tests", status: "Local checks", detail: "These validate repository code only; they do not certify a store release." },
      { name: "Native store packages", status: "Not verified", detail: "No signed Android release or iOS archive was produced in this audit." },
    ],
  },
  {
    title: "External Integrations",
    items: [
      { name: "Bank account aggregation", status: "Unavailable", detail: "A production consent connector and provider credentials are not configured." },
      { name: "PAN and tax verification", status: "Unavailable", detail: "No direct government or vendor integration is configured." },
      { name: "Premium billing", status: "Unavailable", detail: "Purchases and restore remain disabled until a billing provider is configured." },
      { name: "Cloud authentication and database", status: "Needs live verification", detail: "Project credentials are required to verify deployed auth, RLS and sync behavior." },
    ],
  },
  {
    title: "Data Protection",
    items: [
      { name: "Sensitive application logs", status: "Reviewed", detail: "Finance values and account identifiers are excluded from app log messages." },
      { name: "Local data encryption", status: "Not implemented", detail: "AsyncStorage does not encrypt the ledger at rest. Secure storage migration needs a product and architecture decision." },
      { name: "Mobile device verification", status: "Not performed", detail: "Android and iOS behavior was not tested on a connected device in this audit." },
    ],
  },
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

      <Text style={s.t}>Release Readiness</Text>
      <Text style={s.sub}>
        Current implementation status and remaining launch requirements.
      </Text>

      {groups.map(({ title, items }) => (
        <View style={s.group} key={title}>
          <Text style={s.gt}>{title}</Text>
          {items.map((item) => (
            <View style={s.row} key={item.name}>
              <View style={{ flex: 1 }}>
                <Text style={s.name}>{item.name}</Text>
                <Text style={s.detail}>{item.detail}</Text>
              </View>
              <Text style={s.status}>{item.status}</Text>
            </View>
          ))}
        </View>
      ))}

      <View style={s.note}>
        <Ionicons name="information-circle-outline" size={18} color={colors.primary} />
        <Text style={s.noteText}>
          This page is a repository status summary, not a production certification. Live service configuration, mobile device checks and encrypted local storage remain launch blockers.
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
  detail: {
    fontSize: 11,
    lineHeight: 16,
    color: colors.secondary,
    marginTop: 4,
  },
  status: {
    maxWidth: 118,
    marginLeft: 10,
    textAlign: "right",
    color: colors.gold,
    fontSize: 10,
    fontWeight: "900",
    textTransform: "uppercase",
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
