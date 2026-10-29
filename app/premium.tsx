import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, radius, useTheme, ThemeColors } from "@/constants/theme";
import { useFinanceStore } from "@/lib/store";

export default function PremiumScreen() {
  const { colors, isLight } = useTheme();
  const s = React.useMemo(() => createStyles(colors), [colors, isLight]);
  const insets = useSafeAreaInsets();
  const { isPremium, subscriptionTier, upgradeSubscription, restorePurchases } = useFinanceStore();
  const [selectedPlan, setSelectedPlan] = useState<"monthly" | "annual" | "lifetime">("annual");
  const [loading, setLoading] = useState(false);

  const handleUpgrade = async () => {
    setLoading(true);
    try {
      const tier = selectedPlan === "monthly" ? "pro" : "elite";
      const months = selectedPlan === "monthly" ? 1 : selectedPlan === "annual" ? 12 : 120;
      await upgradeSubscription(tier, months);
      Alert.alert(
        "Welcome to " + (tier === "elite" ? "FinanceOS Elite Wealth" : "FinanceOS Pro") + "!",
        "Your account has been upgraded with all premium financial intelligence features unlocked.",
        [{ text: "Explore Features", onPress: () => router.replace("/(tabs)/home") }]
      );
    } catch {
      Alert.alert("Upgrade Failed", "Unable to complete subscription at this time. Please retry.");
    } finally {
      setLoading(false);
    }
  };

  const handleRestore = async () => {
    setLoading(true);
    try {
      await restorePurchases();
      Alert.alert(
        "Purchases Restored",
        "Your active lifetime license and entitlements have been restored successfully."
      );
    } catch {
      Alert.alert("Restore Failed", "No previous active licenses found for this account.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView
      style={s.screen}
      contentContainerStyle={[
        s.content,
        {
          paddingTop: Math.max(insets.top, Platform.OS === "web" ? 24 : 16) + 12,
          paddingBottom: Math.max(insets.bottom, 20) + 40,
        },
      ]}
      showsVerticalScrollIndicator={false}
    >
      {/* Navigation Header */}
      <View style={s.navHeader}>
        <Pressable
          hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
          style={({ pressed }) => [s.backBtn, pressed && s.btnPressed]}
          onPress={() => {
            if (router.canGoBack()) {
              router.back();
            } else {
              router.replace("/(tabs)/home");
            }
          }}
        >
          <Ionicons name="arrow-back" size={20} color={colors.text} />
        </Pressable>
        <View style={{ flex: 1, marginLeft: 14 }}>
          <Text style={s.navTitle}>FinanceOS Pro</Text>
          <Text style={s.navSub}>Institutional-grade wealth intelligence</Text>
        </View>
        <View style={s.currentPill}>
          <View style={s.activeDot} />
          <Text style={s.currentText}>
            {isPremium ? `${subscriptionTier.toUpperCase()} ACTIVE` : "FREE"}
          </Text>
        </View>
      </View>

      {/* Hero Badge Banner */}
      <View style={s.heroCard}>
        <View style={s.heroIconBox}>
          <Ionicons name="sparkles" size={28} color="#FFD700" />
        </View>
        <Text style={s.heroTitle}>Unlock Total Financial Supremacy</Text>
        <Text style={s.heroDesc}>
          Direct RBI Account Aggregator streaming, multi-bank auto-reconciliation, automated PAN & Form 26AS tax tracking, and dual dark/light themes.
        </Text>
      </View>

      {/* Subscription Plans */}
      <Text style={s.sectionTitle}>Select Membership Tier</Text>

      {/* Monthly Plan */}
      <Pressable
        style={[s.planCard, selectedPlan === "monthly" && s.planCardActive]}
        onPress={() => setSelectedPlan("monthly")}
      >
        <View style={s.planRadio}>
          <View style={[s.radioInner, selectedPlan === "monthly" && s.radioInnerActive]} />
        </View>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={s.planName}>FinanceOS Pro Monthly</Text>
          <Text style={s.planSubtitle}>Flexible month-to-month access</Text>
        </View>
        <View style={{ alignItems: "flex-end" }}>
          <Text style={s.planPrice}>₹299</Text>
          <Text style={s.planPeriod}>per month</Text>
        </View>
      </Pressable>

      {/* Annual Plan (Best Value) */}
      <Pressable
        style={[s.planCard, s.planCardFeatured, selectedPlan === "annual" && s.planCardActive]}
        onPress={() => setSelectedPlan("annual")}
      >
        <View style={s.bestValueBadge}>
          <Text style={s.bestValueText}>MOST POPULAR • SAVE 45%</Text>
        </View>
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <View style={s.planRadio}>
            <View style={[s.radioInner, selectedPlan === "annual" && s.radioInnerActive]} />
          </View>
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={s.planName}>FinanceOS Elite Annual</Text>
            <Text style={s.planSubtitle}>Full RBI AA + PAN sync + All Themes</Text>
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <Text style={s.planPrice}>₹1,999</Text>
            <Text style={s.planPeriod}>₹166/mo billed annually</Text>
          </View>
        </View>
      </Pressable>

      {/* Lifetime Plan */}
      <Pressable
        style={[s.planCard, selectedPlan === "lifetime" && s.planCardActive]}
        onPress={() => setSelectedPlan("lifetime")}
      >
        <View style={s.founderBadge}>
          <Text style={s.founderText}>FOUNDER EDITION</Text>
        </View>
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <View style={s.planRadio}>
            <View style={[s.radioInner, selectedPlan === "lifetime" && s.radioInnerActive]} />
          </View>
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={s.planName}>Elite Lifetime Access</Text>
            <Text style={s.planSubtitle}>One-time investment • Zero renewal fees</Text>
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <Text style={s.planPrice}>₹4,999</Text>
            <Text style={s.planPeriod}>pay once, own forever</Text>
          </View>
        </View>
      </Pressable>

      {/* Features Grid */}
      <Text style={s.sectionTitle}>What's Included in Elite</Text>

      <View style={s.featuresList}>
        {[
          {
            icon: "sync-circle-outline",
            title: "Live Bank Auto-Sync Engine",
            desc: "Direct integration with SBI, HDFC, ICICI, Axis & Kotak for automated transaction reconciliation.",
          },
          {
            icon: "finger-print-outline",
            title: "PAN & 26AS Tax Intelligence",
            desc: "Syncs AIS/TIS regulatory records, compares Section 115BAC New vs Old Regime with refund forecasting.",
          },
          {
            icon: "color-palette-outline",
            title: "Obsidian & Ceramic Themes",
            desc: "High-contrast true dark mode and luminous white ceramic light theme with instant toggling.",
          },
          {
            icon: "infinite-outline",
            title: "Unlimited Accounts & Portfolios",
            desc: "Connect unlimited bank accounts, Demat equity, FDs, mutual funds, and loans without restrictions.",
          },
          {
            icon: "shield-checkmark-outline",
            title: "Hardware-Backed Biometric Vault",
            desc: "Client-side encrypted biometric authentication with encrypted multi-device cloud backup.",
          },
        ].map((f, i) => (
          <View key={i} style={s.featureRow}>
            <View style={s.featureIconBox}>
              <Ionicons name={f.icon as any} size={20} color={colors.primary} />
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={s.featureTitle}>{f.title}</Text>
              <Text style={s.featureDesc}>{f.desc}</Text>
            </View>
          </View>
        ))}
      </View>

      {/* Action Button */}
      <Pressable
        style={({ pressed }) => [s.upgradeBtn, pressed && s.btnPressed]}
        onPress={handleUpgrade}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#07090E" />
        ) : (
          <Text style={s.upgradeBtnText}>
            {selectedPlan === "lifetime"
              ? "Get Lifetime Founder Access"
              : selectedPlan === "annual"
              ? "Activate Elite Annual (₹1,999/yr)"
              : "Start Pro Monthly (₹299/mo)"}
          </Text>
        )}
      </Pressable>

      {/* Restore Purchases & Security */}
      <View style={s.footerLinks}>
        <Pressable onPress={handleRestore} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <Text style={s.restoreText}>Restore Purchases</Text>
        </Pressable>
        <Text style={s.guaranteeText}>
          🔒 256-bit Bank Grade Encryption • Cancel Anytime • 7-Day Money-Back Guarantee
        </Text>
      </View>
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
  navHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  btnPressed: {
    opacity: 0.8,
    transform: [{ scale: 0.97 }],
  },
  navTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: colors.text,
  },
  navSub: {
    fontSize: 12,
    color: colors.muted,
  },
  currentPill: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
    backgroundColor: "rgba(16, 185, 129, 0.12)",
    borderWidth: 1,
    borderColor: "rgba(16, 185, 129, 0.25)",
  },
  activeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.green,
    marginRight: 6,
  },
  currentText: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.green,
  },
  heroCard: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: 20,
    borderWidth: 1,
    borderColor: "rgba(255, 215, 0, 0.25)",
    marginBottom: 24,
    alignItems: "center",
    textAlign: "center",
  },
  heroIconBox: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: "rgba(255, 215, 0, 0.12)",
    borderWidth: 1,
    borderColor: "rgba(255, 215, 0, 0.3)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  heroTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: colors.text,
    textAlign: "center",
    marginBottom: 8,
  },
  heroDesc: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.secondary,
    textAlign: "center",
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.text,
    marginBottom: 12,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  planCard: {
    backgroundColor: colors.card,
    borderRadius: radius.md,
    padding: 16,
    borderWidth: 1.5,
    borderColor: colors.border,
    marginBottom: 12,
    flexDirection: "row",
    alignItems: "center",
  },
  planCardFeatured: {
    borderColor: colors.primary,
    backgroundColor: colors.cardElevated,
    flexDirection: "column",
    alignItems: "stretch",
  },
  planCardActive: {
    borderColor: colors.primary,
    backgroundColor: "rgba(56, 189, 248, 0.08)",
  },
  bestValueBadge: {
    alignSelf: "flex-start",
    backgroundColor: colors.primary,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginBottom: 10,
  },
  bestValueText: {
    fontSize: 10,
    fontWeight: "800",
    color: "#07090E",
  },
  founderBadge: {
    alignSelf: "flex-start",
    backgroundColor: "rgba(255, 215, 0, 0.15)",
    borderWidth: 1,
    borderColor: "rgba(255, 215, 0, 0.3)",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginBottom: 10,
  },
  founderText: {
    fontSize: 10,
    fontWeight: "800",
    color: "#FFD700",
  },
  planRadio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "transparent",
  },
  radioInnerActive: {
    backgroundColor: colors.primary,
  },
  planName: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.text,
  },
  planSubtitle: {
    fontSize: 12,
    color: colors.muted,
    marginTop: 2,
  },
  planPrice: {
    fontSize: 18,
    fontWeight: "800",
    color: colors.text,
  },
  planPeriod: {
    fontSize: 11,
    color: colors.muted,
  },
  featuresList: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 24,
  },
  featureRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  featureIconBox: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: "rgba(56, 189, 248, 0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  featureTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.text,
  },
  featureDesc: {
    fontSize: 12,
    color: colors.secondary,
    lineHeight: 17,
    marginTop: 2,
  },
  upgradeBtn: {
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    paddingVertical: 16,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 6,
    marginBottom: 16,
  },
  upgradeBtnText: {
    fontSize: 16,
    fontWeight: "800",
    color: "#07090E",
  },
  footerLinks: {
    alignItems: "center",
    marginTop: 8,
  },
  restoreText: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.primary,
    marginBottom: 12,
    textDecorationLine: "underline",
  },
  guaranteeText: {
    fontSize: 11,
    color: colors.muted,
    textAlign: "center",
    lineHeight: 16,
  },
});
