import React from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, useTheme, ThemeColors } from "@/constants/theme";
import { router } from "expo-router";
import { signOut } from "@/lib/auth";
import { BrandLogo } from "@/components/BrandLogo";

interface HubItem {
  icon: string;
  title: string;
  sub: string;
  path: string;
  badge?: string;
  badgeColor?: string;
}

const FINTECH_INTEGRATIONS: HubItem[] = [
  {
    icon: "chatbubbles-outline",
    title: "SMS Transaction Parser",
    sub: "Manually parse pasted messages or clipboard text",
    path: "/sms-tracker",
    badge: "MANUAL",
    badgeColor: colors.primary,
  },
  {
    icon: "wallet-outline",
    title: "Accounts & Banks",
    sub: "Manage local account records and balances",
    path: "/accounts",
  },
  {
    icon: "document-text-outline",
    title: "Statement & Data Vault",
    sub: "Import CSV, export JSON, statements",
    path: "/data",
  },
  {
    icon: "folder-open-outline",
    title: "Financial Documents",
    sub: "Receipts, tax filings & guarantees",
    path: "/documents",
  },
];

const PLANNING_MODULES: HubItem[] = [
  {
    icon: "calculator-outline",
    title: "Sovereign Tax & Wealth Vault",
    sub: "315 Indian tax rules, SGB, PPF, SCSS & SSY sentinels",
    path: "/sovereign-tax",
    badge: "315 RULES",
    badgeColor: colors.primary,
  },
  {
    icon: "pie-chart-outline",
    title: "Category Budgets",
    sub: "Monthly spending limits & alerts",
    path: "/budgets",
  },
  {
    icon: "repeat-outline",
    title: "Recurring Subscriptions",
    sub: "Scheduled auto-debits & calendar",
    path: "/recurring",
  },
  {
    icon: "flag-outline",
    title: "Financial Goals",
    sub: "Milestones, targets & progress",
    path: "/goals",
  },
];

const SECURITY_VAULT: HubItem[] = [
  {
    icon: "shield-checkmark-outline",
    title: "Security & Privacy",
    sub: "Privacy mode and credential safety",
    path: "/security",
  },
  {
    icon: "cloud-upload-outline",
    title: "Supabase Cloud Sync",
    sub: "Manual ledger and cloud sync when configured",
    path: "/sync",
  },
  {
    icon: "settings-outline",
    title: "System Preferences",
    sub: "Ledger currencies, notifications & formats",
    path: "/settings",
  },
];

export default function More() {
  const { colors, isLight } = useTheme();
  const s = React.useMemo(() => createStyles(colors), [colors, isLight]);
  const insets = useSafeAreaInsets();

  const handleSignOut = async () => {
    await signOut();
    router.replace("/auth");
  };

  const renderSection = (title: string, sub: string, items: HubItem[]) => (
    <View style={s.section}>
      <Text style={s.sectionHeaderTitle}>{title}</Text>
      <Text style={s.sectionHeaderSub}>{sub}</Text>
      <View style={s.sectionCard}>
        {items.map((item, idx) => (
          <Pressable
            key={item.title}
            style={({ pressed }) => [
              s.itemRow,
              idx < items.length - 1 && s.itemBorder,
              pressed && s.itemRowPressed,
            ]}
            onPress={() => router.push(item.path as any)}
            accessibilityRole="button"
            accessibilityLabel={item.title}
            accessibilityHint={item.sub}
          >
            <View style={s.iconWrapper}>
              <Ionicons name={item.icon as any} size={20} color={colors.primary} />
            </View>

            <View style={{ flex: 1, marginLeft: 12, marginRight: 8 }}>
              <View style={s.titleRow}>
                <Text style={s.itemName} numberOfLines={1}>{item.title}</Text>
                {item.badge && (
                  <View style={[s.badgeBox, { borderColor: item.badgeColor || colors.primary }]}>
                    <Text style={[s.badgeText, { color: item.badgeColor || colors.primary }]}>
                      {item.badge}
                    </Text>
                  </View>
                )}
              </View>
              <Text style={s.itemSub} numberOfLines={1}>
                {item.sub}
              </Text>
            </View>

            <Ionicons name="chevron-forward" size={16} color={colors.muted} />
          </Pressable>
        ))}
      </View>
    </View>
  );

  return (
    <ScrollView
      style={s.screen}
      contentContainerStyle={[
        s.content,
        {
          paddingTop: Math.max(insets.top, Platform.OS === "web" ? 24 : 16) + 10,
          paddingBottom: Math.max(insets.bottom, 20) + 80,
        },
      ]}
    >
      {/* Header Banner */}
      <View style={s.headerBanner}>
        <BrandLogo size="sm" />
        <View style={{ flex: 1, marginLeft: 14 }}>
          <Text style={s.headerTitle}>More</Text>
          <Text style={s.headerSub}>Manage your money and preferences</Text>
        </View>
      </View>

      {/* FinTech Integrations */}
      {renderSection(
        "Manage",
        "Accounts and your financial data",
        FINTECH_INTEGRATIONS
      )}

      {renderSection(
        "Plan ahead",
        "Budgets, recurring payments, and goals",
        PLANNING_MODULES
      )}

      {renderSection(
        "Preferences",
        "App security and settings",
        SECURITY_VAULT
      )}

      {/* Sign Out Button */}
      <Pressable
        style={({ pressed }) => [s.logoutBtn, pressed && s.logoutPressed]}
        onPress={handleSignOut}
        accessibilityRole="button"
        accessibilityLabel="Sign out of FinanceOS"
      >
        <Ionicons name="log-out-outline" size={18} color={colors.rose} />
        <Text style={s.logoutText}>Sign Out</Text>
      </Pressable>
    </ScrollView>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: 18,
    maxWidth: 800,
    width: "100%",
    alignSelf: "center",
  },
  headerBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.card,
    borderRadius: 22,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 24,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "900",
    color: colors.text,
    letterSpacing: -0.2,
  },
  headerSub: {
    fontSize: 11,
    color: colors.secondary,
    marginTop: 2,
    fontWeight: "600",
  },
  section: {
    marginBottom: 22,
  },
  sectionHeaderTitle: {
    fontSize: 14,
    fontWeight: "900",
    color: colors.text,
    letterSpacing: -0.1,
  },
  sectionHeaderSub: {
    fontSize: 11,
    color: colors.secondary,
    marginTop: 2,
    marginBottom: 10,
    fontWeight: "600",
  },
  sectionCard: {
    backgroundColor: colors.card,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
  },
  itemRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: 15,
  },
  itemBorder: {
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255, 255, 255, 0.05)",
  },
  itemRowPressed: {
    backgroundColor: "rgba(255, 255, 255, 0.04)",
  },
  iconWrapper: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: "rgba(56, 189, 248, 0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  itemName: {
    fontSize: 14,
    fontWeight: "800",
    color: colors.text,
  },
  itemSub: {
    fontSize: 11,
    color: colors.secondary,
    marginTop: 2,
  },
  badgeBox: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
  },
  badgeText: {
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 0.5,
  },
  logoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(244, 63, 94, 0.1)",
    height: 52,
    borderRadius: 16,
    gap: 8,
    borderWidth: 1,
    borderColor: "rgba(244, 63, 94, 0.25)",
    marginTop: 10,
  },
  logoutPressed: {
    opacity: 0.8,
  },
  logoutText: {
    fontSize: 14,
    fontWeight: "900",
    color: colors.rose,
  },
});
