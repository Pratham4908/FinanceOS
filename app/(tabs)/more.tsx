import React, { useState } from "react";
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
import { useFinanceStore } from "@/lib/store";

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
    icon: "finger-print",
    title: "PAN & Tax Hub",
    sub: "Direct NSDL verification & AIS/26AS tax records",
    path: "/pan-verification",
    badge: "INDIAN FINTECH",
    badgeColor: colors.primary,
  },
  {
    icon: "wallet-outline",
    title: "Accounts & Banks",
    sub: "HDFC, SBI, ICICI & credit cards",
    path: "/accounts",
  },
  {
    icon: "sparkles-outline",
    title: "Pro & Elite Membership",
    sub: "Live AA sync, PAN vault & all themes",
    path: "/premium",
    badge: "PRO",
    badgeColor: colors.gold,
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

const WEALTH_MODULES: HubItem[] = [
  {
    icon: "sparkles",
    title: "FinancesOS AI Copilot",
    sub: "Answers any question with your live numbers",
    path: "/copilot",
    badge: "AI COPILOT",
    badgeColor: colors.green,
  },
  {
    icon: "lock-closed-outline",
    title: "Fixed Deposits (FDs)",
    sub: "Term deposits, quarterly compounding & 80C",
    path: "/fixed-deposits",
    badge: "GUARANTEED",
    badgeColor: colors.gold,
  },
  {
    icon: "shield-checkmark-outline",
    title: "Savings & Budget Sweep",
    sub: "Month-end automated budget surplus vault",
    path: "/savings",
    badge: "AUTOMATED",
    badgeColor: colors.green,
  },
  {
    icon: "trending-up-outline",
    title: "Investments & Demat",
    sub: "CDSL/NSDL stocks, mutual fund folios & XIRR",
    path: "/investments",
    badge: "PORTFOLIO",
    badgeColor: colors.green,
  },
  {
    icon: "card-outline",
    title: "Liabilities & Loans",
    sub: "Home loans, car loans & credit utilization",
    path: "/liabilities",
  },
  {
    icon: "analytics-outline",
    title: "Net Worth Analytics",
    sub: "Historical balance sheet & trajectory",
    path: "/networth",
  },
  {
    icon: "pulse-outline",
    title: "Investment Ledger",
    sub: "Capital gains, buys, sells & dividends",
    path: "/investment-ledger",
  },
];

const PLANNING_MODULES: HubItem[] = [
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
    icon: "bar-chart-outline",
    title: "Executive Reports",
    sub: "Monthly financial summaries & audits",
    path: "/reports",
  },
  {
    icon: "flag-outline",
    title: "Financial Goals",
    sub: "Milestones, targets & progress",
    path: "/goals",
  },
  {
    icon: "sparkles-outline",
    title: "Spending Insights",
    sub: "Anomaly detection & merchant signals",
    path: "/insights",
  },
];

const SECURITY_VAULT: HubItem[] = [
  {
    icon: "shield-checkmark-outline",
    title: "Biometrics & Vault Lock",
    sub: "Fingerprint / FaceID & app security",
    path: "/security",
  },
  {
    icon: "cloud-upload-outline",
    title: "Supabase Cloud Sync",
    sub: "Multi-device real-time ledger sync",
    path: "/sync",
  },
  {
    icon: "settings-outline",
    title: "System Preferences",
    sub: "Ledger currencies, notifications & formats",
    path: "/settings",
  },
];

const DEV_DIAGNOSTICS: HubItem[] = [
  { icon: "medkit-outline", title: "App Health & Diagnostics", sub: "Runtime probe", path: "/diagnostics" },
  { icon: "sync-outline", title: "Sync Queue & Conflicts", sub: "Offline sync audit", path: "/sync-queue" },
  { icon: "shield-outline", title: "Security Architecture", sub: "Integrity review", path: "/audit" },
];

export default function More() {
  const { colors, isLight } = useTheme();
  const s = React.useMemo(() => createStyles(colors), [colors, isLight]);
  const insets = useSafeAreaInsets();
  const [showDevTools, setShowDevTools] = useState(false);
  const { isPremium, subscriptionTier } = useFinanceStore();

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
          <Text style={s.headerTitle}>Control Hub</Text>
          <Text style={s.headerSub}>Executive modules & FinTech services</Text>
        </View>
      </View>

      {/* Pro Membership Banner */}
      <Pressable
        style={s.proBanner}
        onPress={() => router.push("/premium")}
        accessibilityRole="button"
        accessibilityLabel="FinanceOS Pro Membership"
      >
        <View style={s.proBannerLeft}>
          <View style={s.proIconCircle}>
            <Ionicons name="sparkles" size={20} color="#FBBF24" />
          </View>
          <View style={{ flex: 1, marginLeft: 12, marginRight: 8 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
              <Text style={s.proBannerTitle} numberOfLines={1}>FinanceOS {isPremium ? "Pro Edition" : "Standard"}</Text>
              <View style={s.proPill}>
                <Text style={s.proPillText}>
                  {subscriptionTier === "elite" ? "ELITE" : isPremium ? "PRO" : "UPGRADE"}
                </Text>
              </View>
            </View>
            <Text style={s.proBannerSub} numberOfLines={1}>
              Bank Auto-Sync • Real-Time PAN Vault • All Themes
            </Text>
          </View>
        </View>
        <Ionicons name="chevron-forward" size={16} color={colors.gold} />
      </Pressable>

      {/* FinTech Integrations */}
      {renderSection(
        "FinTech Integrations & Data Feeds",
        "Direct Indian banking, statements & regulatory PAN",
        FINTECH_INTEGRATIONS
      )}

      {/* Wealth & Balance Sheet */}
      {renderSection(
        "Wealth & Portfolios",
        "Demat holdings, mutual funds, FDs & loan tracking",
        WEALTH_MODULES
      )}

      {/* Planning & Intelligence */}
      {renderSection(
        "Planning & Intelligence",
        "Budgets, subscriptions, goals & analytical insights",
        PLANNING_MODULES
      )}

      {/* Security & Cloud Vault */}
      {renderSection(
        "Security & Vault",
        "Supabase cloud persistence, biometrics & settings",
        SECURITY_VAULT
      )}

      {/* Developer Diagnostic Toggle */}
      <View style={{ marginTop: 8, marginBottom: 14 }}>
        <Pressable
          style={s.devToggleBtn}
          onPress={() => setShowDevTools(!showDevTools)}
        >
          <Ionicons name="code-slash-outline" size={16} color={colors.secondary} />
          <Text style={s.devToggleText}>
            {showDevTools ? "Hide Advanced Developer Tools" : "Advanced Developer Tools"}
          </Text>
          <Ionicons
            name={showDevTools ? "chevron-up" : "chevron-down"}
            size={14}
            color={colors.secondary}
          />
        </Pressable>

        {showDevTools && (
          <View style={[s.sectionCard, { marginTop: 10 }]}>
            {DEV_DIAGNOSTICS.map((item, idx) => (
              <Pressable
                key={item.title}
                style={({ pressed }) => [
                  s.itemRow,
                  idx < DEV_DIAGNOSTICS.length - 1 && s.itemBorder,
                  pressed && s.itemRowPressed,
                ]}
                onPress={() => router.push(item.path as any)}
              >
                <View style={[s.iconWrapper, { backgroundColor: "rgba(255, 255, 255, 0.05)" }]}>
                  <Ionicons name={item.icon as any} size={18} color={colors.secondary} />
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={s.itemName}>{item.title}</Text>
                  <Text style={s.itemSub}>{item.sub}</Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color={colors.muted} />
              </Pressable>
            ))}
          </View>
        )}
      </View>

      {/* Sign Out Button */}
      <Pressable
        style={({ pressed }) => [s.logoutBtn, pressed && s.logoutPressed]}
        onPress={handleSignOut}
      >
        <Ionicons name="log-out-outline" size={18} color={colors.rose} />
        <Text style={s.logoutText}>Sign Out & Lock Vault</Text>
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
  devToggleBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
  },
  devToggleText: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.secondary,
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
  proBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colors.card,
    borderRadius: 20,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "rgba(245, 158, 11, 0.35)",
  },
  proBannerLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  proIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: "rgba(245, 158, 11, 0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  proBannerTitle: {
    fontSize: 15,
    fontWeight: "900",
    color: colors.text,
  },
  proPill: {
    backgroundColor: "rgba(245, 158, 11, 0.15)",
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "rgba(245, 158, 11, 0.3)",
  },
  proPillText: {
    fontSize: 9,
    fontWeight: "900",
    color: "#FBBF24",
    letterSpacing: 0.5,
  },
  proBannerSub: {
    fontSize: 11,
    fontWeight: "600",
    color: colors.secondary,
    marginTop: 3,
  },
});
