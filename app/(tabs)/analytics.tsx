import React, { useMemo } from "react";
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { safeGoBack } from "@/lib/navigationBack";
import { colors, useTheme, ThemeColors } from "@/constants/theme";
import { formatINR, monthlyCashFlow } from "@/lib/finance";
import { router } from "expo-router";
import { useFinanceStore } from "@/lib/store";
import { InteractiveCategoryBubbleCloud } from "@/components/InteractiveCategoryBubbleCloud";

export default function Analytics() {
  const { colors, isLight } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors, isLight]);
  const insets = useSafeAreaInsets();
  const { transactions, hideBalances } = useFinanceStore();
  const cf = useMemo(() => monthlyCashFlow(transactions), [transactions]);
  const rate = cf.income ? Math.max(0, (cf.income - cf.expenses) / cf.income) : 0;

  const categoryBreakdown = useMemo(() => {
    const expenseTx = transactions.filter((t) => t.type === "expense");
    const totalExp = expenseTx.reduce((sum, t) => sum + t.amount, 0) || 1;
    const catMap = new Map<string, number>();

    for (const t of expenseTx) {
      const cat = t.category || "Other";
      catMap.set(cat, (catMap.get(cat) || 0) + t.amount);
    }

    return Array.from(catMap.entries())
      .map(([name, amount]) => ({
        name,
        amount,
        pct: Math.round((amount / totalExp) * 100),
      }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 6);
  }, [transactions]);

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
    >
      <View style={s.headerRow}>
        <Pressable
          style={s.backBtn}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          onPress={() => safeGoBack("/finance-more")}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Ionicons name="arrow-back" size={20} color={colors.text} />
        </Pressable>
        <View style={s.header}>
          <Text style={s.title}>Wealth Analytics</Text>
          <Text style={s.subtitle}>Deep cash flow intelligence & spend velocity</Text>
        </View>
      </View>

      {/* Savings Rate Hero */}
      <View style={s.card}>
        <View style={s.labelRow}>
          <Text style={s.label}>SAVINGS RATE</Text>
          <View style={s.rateBadge}>
            <Ionicons name="trending-up" size={13} color={colors.green} />
            <Text style={s.rateBadgeText}>{rate >= 0.2 ? "OPTIMAL" : "BUILDING"}</Text>
          </View>
        </View>

        <Text style={s.big}>{Math.round(rate * 100)}%</Text>
        <View style={s.track}>
          <View style={[s.fill, { width: `${Math.min(100, Math.max(5, rate * 100))}%` }]} />
        </View>
        <Text style={s.trackSub}>
          {cf.income - cf.expenses >= 0
            ? `Retained ${hideBalances ? "••••••" : `+${formatINR(cf.income - cf.expenses)}`} from total income this month`
            : `Outflow exceeded inflow by ${hideBalances ? "••••••" : `-${formatINR(cf.expenses - cf.income)}`}`}
        </Text>
      </View>

      {/* Cash Flow Split */}
      <View style={s.row}>
        <View style={s.smallCard}>
          <View style={[s.metricIcon, { backgroundColor: "rgba(16, 185, 129, 0.12)" }]}>
            <Ionicons name="arrow-down" size={16} color={colors.green} />
          </View>
          <Text style={s.label}>TOTAL INFLOW</Text>
          <Text style={[s.metric, { color: colors.green }]}>{hideBalances ? "••••••" : `+${formatINR(cf.income)}`}</Text>
        </View>

        <View style={s.smallCard}>
          <View style={[s.metricIcon, { backgroundColor: "rgba(244, 63, 94, 0.12)" }]}>
            <Ionicons name="arrow-up" size={16} color={colors.rose} />
          </View>
          <Text style={s.label}>TOTAL OUTFLOW</Text>
          <Text style={[s.metric, { color: colors.rose }]}>{hideBalances ? "••••••" : `-${formatINR(cf.expenses)}`}</Text>
        </View>
      </View>

      {/* Category Spend Distribution (Feature 9: Interactive Bubble Cloud) */}
      <InteractiveCategoryBubbleCloud
        transactions={transactions}
        hideBalances={hideBalances}
        onAddTransactionCategory={() => {
          router.push("/(tabs)/transactions");
        }}
      />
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
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
    gap: 12,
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
  header: {
    flex: 1,
  },
  title: {
    fontSize: 24,
    fontWeight: "900",
    color: colors.text,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 12,
    color: colors.secondary,
    marginTop: 4,
    fontWeight: "600",
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: 22,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  labelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  label: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.2,
    color: colors.secondary,
  },
  rateBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(16, 185, 129, 0.15)",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    gap: 4,
  },
  rateBadgeText: {
    fontSize: 9,
    fontWeight: "900",
    color: colors.green,
    letterSpacing: 0.5,
  },
  big: {
    fontSize: 38,
    fontWeight: "900",
    color: colors.text,
    marginTop: 8,
    letterSpacing: -0.5,
  },
  track: {
    height: 8,
    backgroundColor: colors.track,
    borderRadius: 4,
    marginTop: 14,
    overflow: "hidden",
  },
  fill: {
    height: "100%",
    backgroundColor: colors.primary,
    borderRadius: 4,
  },
  trackSub: {
    fontSize: 11,
    color: colors.secondary,
    marginTop: 10,
    fontWeight: "600",
  },
  row: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 16,
  },
  smallCard: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.border,
  },
  metricIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  metric: {
    fontSize: 18,
    fontWeight: "900",
    marginTop: 6,
    letterSpacing: -0.2,
  },
  section: {
    fontSize: 15,
    fontWeight: "900",
    color: colors.text,
    marginBottom: 16,
  },
  emptyText: {
    fontSize: 12,
    color: colors.secondary,
    paddingVertical: 10,
  },
  category: {
    paddingVertical: 8,
  },
  catHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  catName: {
    fontSize: 13,
    fontWeight: "800",
    color: colors.text,
  },
  catAmount: {
    fontSize: 12,
    fontWeight: "800",
    color: colors.secondary,
  },
  catTrack: {
    height: 6,
    backgroundColor: colors.track,
    borderRadius: 3,
    overflow: "hidden",
  },
  catFill: {
    height: "100%",
    backgroundColor: colors.primary,
    borderRadius: 3,
  },
});
