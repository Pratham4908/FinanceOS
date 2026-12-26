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
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme, ThemeColors } from "@/constants/theme";
import { consolidatedNetWorth, formatINR, formatCompactINR, hasNonInrRecords, totalAssets as computeTotalAssets, totalLiabilities as computeTotalLiabilities } from "@/lib/finance";
import { CurrencyNotice } from "@/components/CurrencyNotice";
import { seriesChange, sortSnapshots } from "@/lib/networth";
import { useFinanceStore } from "@/lib/store";

export default function NetWorthScreen() {
  const { colors, isLight } = useTheme();
  const s = React.useMemo(() => createStyles(colors), [colors, isLight]);
  const insets = useSafeAreaInsets();
  const { snapshots, accounts, assets, holdings, liabilities, fixedDeposits, hideBalances } = useFinanceStore();

  const totalLiquidAssetsAndFds = computeTotalAssets(accounts, assets, [], fixedDeposits);
  const totalHoldings = holdings.reduce((sum, h) => sum + Math.max(0, h.quantity * h.currentPrice), 0);
  const totalDebt = computeTotalLiabilities(accounts, liabilities);

  const currentNetWorth = consolidatedNetWorth({
    accounts,
    assets,
    liabilities,
    holdings,
    fixedDeposits,
  });
  const orderedSnapshots = React.useMemo(() => sortSnapshots(snapshots), [snapshots]);
  const change = seriesChange(orderedSnapshots);
  const maskFull = (v: number) => (hideBalances ? "••••••" : formatINR(v));
  const maskCompact = (v: number) => (hideBalances ? "••••" : formatCompactINR(v));

  return (
    <ScrollView
      style={s.screen}
      contentContainerStyle={[
        s.content,
        {
          paddingTop: Math.max(insets.top, Platform.OS === "web" ? 24 : 16) + 12,
          paddingBottom: Math.max(insets.bottom, 20) + 60,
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

        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={s.title}>Net Worth Analytics</Text>
          <Text style={s.sub}>Historical balance sheet and wealth progression</Text>
        </View>
      </View>

      {hasNonInrRecords(accounts, holdings) && <CurrencyNotice />}
      {/* Hero Card */}
      <View style={s.hero}>
        <Text style={s.label}>TOTAL CONSOLIDATED NET WORTH</Text>
        <Text style={s.value}>{maskFull(currentNetWorth)}</Text>
        {change && (
          <Text style={s.change}>
            {hideBalances
              ? `•••• · ${change.percent.toFixed(1)}% since last snapshot`
              : `${change.amount >= 0 ? "+" : ""}${formatCompactINR(change.amount)} · ${change.percent.toFixed(1)}% since last snapshot`}
          </Text>
        )}

        <View style={s.heroStatsRow}>
          <View style={s.statCol}>
            <Text style={s.statLabel}>LIQUID, ASSETS & FDs</Text>
            <Text style={s.statVal}>{maskCompact(totalLiquidAssetsAndFds)}</Text>
          </View>
          <View style={s.statCol}>
            <Text style={s.statLabel}>INVESTMENTS</Text>
            <Text style={s.statVal}>{maskCompact(totalHoldings)}</Text>
          </View>
          <View style={s.statCol}>
            <Text style={s.statLabel}>LIABILITIES</Text>
            <Text style={[s.statVal, { color: colors.rose }]}>
              {hideBalances ? "••••" : `-${formatCompactINR(totalDebt)}`}
            </Text>
          </View>
        </View>
      </View>

      <Text style={s.section}>Snapshot History</Text>

      {orderedSnapshots.length ? (
        orderedSnapshots
          .slice()
          .reverse()
          .map((x) => (
            <View style={s.row} key={x.id}>
              <View style={s.dot}>
                <Ionicons name="calendar-outline" size={16} color={colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.date}>{new Date(x.date).toLocaleDateString("en-IN")}</Text>
                <Text style={s.meta}>
                  Assets {maskCompact(x.assets)} · Liabilities {maskCompact(x.liabilities)}
                </Text>
              </View>
              <Text style={s.amount}>{maskCompact(x.netWorth)}</Text>
            </View>
          ))
      ) : (
        <View style={s.empty}>
          <Ionicons name="analytics-outline" size={36} color={colors.primary} />
          <Text style={s.emptyT}>No Historical Snapshots Yet</Text>
          <Text style={s.emptySub}>
            Periodic snapshots are automatically recorded as your wealth changes.
          </Text>
        </View>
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
    padding: 20,
    maxWidth: 800,
    width: "100%",
    alignSelf: "center",
  },
  head: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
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
  title: {
    fontSize: 26,
    fontWeight: "900",
    color: colors.text,
  },
  sub: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.secondary,
    marginTop: 2,
  },
  hero: {
    backgroundColor: colors.card,
    borderRadius: 22,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: colors.border,
  },
  label: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1,
    color: colors.secondary,
  },
  value: {
    fontSize: 32,
    fontWeight: "900",
    color: colors.text,
    marginTop: 6,
  },
  change: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.green,
    marginTop: 4,
  },
  heroStatsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  statCol: {
    alignItems: "flex-start",
  },
  statLabel: {
    fontSize: 9,
    fontWeight: "800",
    color: colors.secondary,
  },
  statVal: {
    fontSize: 14,
    fontWeight: "900",
    color: colors.text,
    marginTop: 2,
  },
  section: {
    fontSize: 17,
    fontWeight: "900",
    color: colors.text,
    marginBottom: 12,
  },
  row: {
    backgroundColor: colors.card,
    borderRadius: 18,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  dot: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "rgba(56, 189, 248, 0.12)",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  date: {
    fontSize: 14,
    fontWeight: "800",
    color: colors.text,
  },
  meta: {
    fontSize: 11,
    color: colors.secondary,
    marginTop: 2,
  },
  amount: {
    fontSize: 15,
    fontWeight: "900",
    color: colors.text,
  },
  empty: {
    backgroundColor: colors.card,
    borderRadius: 20,
    padding: 30,
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.border,
    marginTop: 10,
  },
  emptyT: {
    fontSize: 16,
    fontWeight: "900",
    color: colors.text,
    marginTop: 12,
  },
  emptySub: {
    fontSize: 12,
    color: colors.secondary,
    textAlign: "center",
    marginTop: 4,
  },
});
