import React, { useCallback } from "react";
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
import { router, useFocusEffect } from "expo-router";
import { BrandLogo } from "@/components/BrandLogo";
import * as Haptics from "expo-haptics";
import { getHiddenPagePaths } from "@/lib/pageVisibility";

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
    icon: "mic-outline",
    title: "Voice Expense Tracker",
    sub: "Speak in English, Hindi, Hinglish, or Marathi",
    path: "/voice",
    badge: "VOICE",
    badgeColor: "#8B5CF6",
  },
  {
    icon: "radio-outline",
    title: "Background Voice & Schedules",
    sub: "Foreground service notification and timed windows",
    path: "/voice-background",
    badge: "SCHEDULE",
    badgeColor: "#EC4899",
  },
  {
    icon: "chatbubbles-outline",
    title: "SMS Parser",
    sub: "Review and import messages",
    path: "/sms-tracker",
    badge: "AUTO",
    badgeColor: colors.primary,
  },
  {
    icon: "git-merge-outline",
    title: "Voice & SMS Reconciliation",
    sub: "Detect and merge duplicate entries safely",
    path: "/reconciliation",
    badge: "VERIFY",
    badgeColor: "#10B981",
  },
  {
    icon: "wallet-outline",
    title: "Accounts & Banks",
    sub: "Accounts and balances",
    path: "/accounts",
  },
  {
    icon: "document-text-outline",
    title: "Data & Backups",
    sub: "Import, export and restore records",
    path: "/data",
  },
  {
    icon: "folder-open-outline",
    title: "Financial Documents",
    sub: "Receipts and tax documents",
    path: "/documents",
  },
];

const WEALTH_AND_SAVINGS: HubItem[] = [
  {
    icon: "shield-checkmark-outline",
    title: "Savings & Wealth Vault",
    sub: "Unused-budget rules and totals",
    path: "/savings",
    badge: "SETUP",
    badgeColor: "#10B981",
  },
  {
    icon: "lock-closed-outline",
    title: "Fixed Deposits (FDs)",
    sub: "Principal, terms, and maturity",
    path: "/fixed-deposits",
    badge: "TRACKER",
    badgeColor: "#F59E0B",
  },
];

const PLANNING_MODULES: HubItem[] = [
  {
    icon: "repeat-outline",
    title: "Recurring Subscriptions",
    sub: "Manage recurring income and payments",
    path: "/recurring",
  },
  {
    icon: "calendar-outline",
    title: "Calendar & due dates",
    sub: "Review payments, goals, and reminders",
    path: "/calendar",
  },
];

const TRACK_AND_REVIEW: HubItem[] = [
  {
    icon: "cube-outline",
    title: "Assets",
    sub: "Owned property and valuables",
    path: "/more-assets",
  },
  {
    icon: "card-outline",
    title: "Liabilities",
    sub: "Loans and outstanding balances",
    path: "/liabilities",
  },
  {
    icon: "trending-up-outline",
    title: "Investments",
    sub: "Holdings and activity",
    path: "/investments",
  },
  {
    icon: "pie-chart-outline",
    title: "Wealth analytics",
    sub: "Cash flow and spending",
    path: "/more-analytics",
  },
  {
    icon: "bar-chart-outline",
    title: "Reports",
    sub: "Monthly income and spending",
    path: "/reports",
  },
  {
    icon: "bulb-outline",
    title: "Insights",
    sub: "Patterns in your records",
    path: "/insights",
  },
  {
    icon: "notifications-outline",
    title: "Alerts",
    sub: "Reminders from saved records",
    path: "/alerts",
  },
  {
    icon: "wallet-outline",
    title: "Net worth",
    sub: "Accounts, assets, and debts",
    path: "/networth",
  },
];

const PREFERENCES: HubItem[] = [
  {
    icon: "settings-outline",
    title: "System Preferences",
    sub: "Appearance, message import, privacy, and cloud",
    path: "/settings",
  },
];

export default function More() {
  const { colors, isLight } = useTheme();
  const s = React.useMemo(() => createStyles(colors), [colors, isLight]);
  const insets = useSafeAreaInsets();
  const [hiddenPagePaths, setHiddenPagePaths] = React.useState<string[]>([]);
  const [visibilityLoaded, setVisibilityLoaded] = React.useState(false);

  useFocusEffect(useCallback(() => {
    let active = true;
    void getHiddenPagePaths().then((paths) => {
      if (!active) return;
      setHiddenPagePaths(paths);
      setVisibilityLoaded(true);
    });
    return () => { active = false; };
  }, []));

  const renderSection = (title: string, sub: string, items: HubItem[]) => {
    const visibleItems = items.filter((item) => !hiddenPagePaths.includes(item.path));
    if (!visibleItems.length) return null;
    return (
      <View style={s.section}>
        <Text style={s.sectionHeaderTitle}>{title}</Text>
        <Text style={s.sectionHeaderSub}>{sub}</Text>
        <View style={s.sectionCard}>
        {visibleItems.map((item, idx) => (
          <Pressable
            key={item.title}
            style={({ pressed }) => [
              s.itemRow,
              idx < visibleItems.length - 1 && s.itemBorder,
              pressed && s.itemRowPressed,
            ]}
            onPress={() => {
              void Haptics.selectionAsync().catch(() => {});
              router.push(item.path as any);
            }}
            accessibilityRole="button"
            accessibilityLabel={`${item.title}. ${item.sub}`}
            accessibilityHint={`Opens ${item.title}.`}
          >
            <View style={s.iconWrapper}>
              <Ionicons name={item.icon as any} size={20} color={colors.primary} />
            </View>

            <View style={{ flex: 1, marginLeft: 12, marginRight: 8 }}>
              <View style={s.titleRow}>
                <Text style={s.itemName} numberOfLines={2}>
                  {item.title}
                </Text>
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
  };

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
          <Text style={s.headerSub}>Accounts, plans, and preferences</Text>
        </View>
        <Pressable
          style={({ pressed }) => [s.homeButton, pressed && s.itemRowPressed]}
          onPress={() => router.replace("/(tabs)/home")}
          accessibilityRole="button"
          accessibilityLabel="Return to Home"
        >
          <Ionicons name="home-outline" size={18} color={colors.primary} />
        </Pressable>
      </View>

      {/* FinTech Integrations */}
      {visibilityLoaded && renderSection(
        "Manage",
        "Accounts and your financial data",
        FINTECH_INTEGRATIONS
      )}

      {visibilityLoaded && renderSection(
        "Schedule",
        "Recurring payments and due dates",
        PLANNING_MODULES
      )}

      {visibilityLoaded && renderSection(
        "Track & review",
        "Your wider financial picture and monthly patterns",
        TRACK_AND_REVIEW
      )}

      {visibilityLoaded && renderSection(
        "Savings & Term Deposits",
        "Month-end budget sweeps and fixed deposits",
        WEALTH_AND_SAVINGS
      )}

      {renderSection(
        "Preferences",
        "Appearance, privacy, and account",
        PREFERENCES
      )}

    </ScrollView>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: 16,
    maxWidth: 800,
    width: "100%",
    alignSelf: "center",
  },
  headerBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.card,
    borderRadius: 22,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 18,
  },
  homeButton: {
    width: 40,
    height: 40,
    flexShrink: 0,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(16, 185, 129, 0.1)",
    borderWidth: 1,
    borderColor: "rgba(16, 185, 129, 0.28)",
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
    marginBottom: 16,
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
    minHeight: 62,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  itemBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  itemRowPressed: {
    backgroundColor: colors.cardElevated,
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
    minWidth: 0,
  },
  itemName: {
    flexShrink: 1,
    minWidth: 0,
    fontSize: 14,
    fontWeight: "800",
    color: colors.text,
  },
  itemSub: {
    fontSize: 11,
    color: colors.secondary,
    marginTop: 2,
    lineHeight: 15,
  },
  badgeBox: {
    flexShrink: 0,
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
});
