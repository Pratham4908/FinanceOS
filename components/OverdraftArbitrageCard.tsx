import React, { useState, useMemo } from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/constants/theme";
import { calculateOverdraftVsBreakFd } from "@/lib/overdraftArbitrage";
import * as Haptics from "expo-haptics";

const BORROW_PRESETS = [100000, 200000, 400000];
const DURATION_PRESETS = [30, 45, 90];

export function OverdraftArbitrageCard() {
  const { colors, isLight } = useTheme();
  const [borrowAmount, setBorrowAmount] = useState<number>(200000);
  const [durationDays, setDurationDays] = useState<number>(45);

  const report = useMemo(() => {
    return calculateOverdraftVsBreakFd({
      collateralFdValueInr: 1000000,
      collateralFdRatePct: 7.1,
      borrowAmountNeededInr: borrowAmount,
      durationDays,
    });
  }, [borrowAmount, durationDays]);

  const s = useMemo(
    () =>
      StyleSheet.create({
        container: {
          backgroundColor: isLight ? "#ffffff" : "#19161d",
          borderRadius: 20,
          padding: 18,
          marginBottom: 16,
          borderWidth: 1,
          borderColor: isLight ? "#e9d5ff" : "#7e22ce",
          shadowColor: "#a855f7",
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: isLight ? 0.08 : 0.25,
          shadowRadius: 10,
          elevation: 3,
        },
        headerRow: {
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 12,
        },
        titleContainer: {
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
        },
        iconBubble: {
          width: 36,
          height: 36,
          borderRadius: 18,
          backgroundColor: isLight ? "#f3e8ff" : "#581c87",
          alignItems: "center",
          justifyContent: "center",
        },
        cardTitle: {
          fontSize: 16,
          fontWeight: "700",
          color: colors.text,
        },
        subHeader: {
          fontSize: 12,
          color: colors.secondary,
        },
        badge: {
          flexDirection: "row",
          alignItems: "center",
          gap: 4,
          paddingHorizontal: 8,
          paddingVertical: 4,
          borderRadius: 10,
          backgroundColor: isLight ? "#f3e8ff" : "#581c87",
        },
        badgeText: {
          fontSize: 11,
          fontWeight: "800",
          color: isLight ? "#7e22ce" : "#d8b4fe",
        },
        heroBox: {
          backgroundColor: isLight ? "#faf5ff" : "#3b0764",
          borderRadius: 14,
          padding: 14,
          alignItems: "center",
          marginBottom: 12,
          borderWidth: 1,
          borderColor: isLight ? "#d8b4fe" : "#6b21a8",
        },
        heroLabel: {
          fontSize: 11,
          fontWeight: "700",
          color: isLight ? "#7e22ce" : "#d8b4fe",
          marginBottom: 2,
        },
        heroValue: {
          fontSize: 24,
          fontWeight: "800",
          color: isLight ? "#6b21a8" : "#f3e8ff",
        },
        heroSub: {
          fontSize: 11,
          color: colors.secondary,
          marginTop: 2,
        },
        compRow: {
          flexDirection: "row",
          gap: 8,
          marginBottom: 12,
        },
        compCol: {
          flex: 1,
          backgroundColor: isLight ? "#f8fafc" : "#1f1d2b",
          padding: 10,
          borderRadius: 12,
          borderWidth: 1,
          borderColor: isLight ? "#e2e8f0" : "#2d2a3d",
        },
        compColRed: {
          backgroundColor: isLight ? "#fef2f2" : "#450a0a",
          borderColor: isLight ? "#fecaca" : "#991b1b",
        },
        compColGreen: {
          backgroundColor: isLight ? "#f0fdf4" : "#064e3b",
          borderColor: isLight ? "#86efac" : "#059669",
        },
        compColTitle: {
          fontSize: 10,
          fontWeight: "700",
          color: colors.secondary,
          marginBottom: 2,
        },
        compColVal: {
          fontSize: 14,
          fontWeight: "800",
          color: colors.text,
        },
        compColSub: {
          fontSize: 10,
          color: colors.secondary,
          marginTop: 2,
        },
        chipsRow: {
          flexDirection: "row",
          gap: 6,
          marginBottom: 10,
        },
        chip: {
          flex: 1,
          paddingVertical: 6,
          alignItems: "center",
          justifyContent: "center",
          borderRadius: 8,
          backgroundColor: isLight ? "#f1f5f9" : "#2d2638",
        },
        chipActive: {
          backgroundColor: isLight ? "#f3e8ff" : "#6b21a8",
        },
        chipText: {
          fontSize: 11,
          fontWeight: "600",
          color: colors.secondary,
        },
        chipTextActive: {
          color: isLight ? "#7e22ce" : "#ffffff",
          fontWeight: "800",
        },
        recFooter: {
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
          backgroundColor: isLight ? "#f0fdf4" : "#022c22",
          padding: 10,
          borderRadius: 10,
        },
        recText: {
          flex: 1,
          fontSize: 11,
          color: isLight ? "#166534" : "#86efac",
          lineHeight: 15,
        },
      }),
    [colors, isLight]
  );

  return (
    <View style={s.container}>
      <View style={s.headerRow}>
        <View style={s.titleContainer}>
          <View style={s.iconBubble}>
            <Ionicons name="key" size={18} color={isLight ? "#9333ea" : "#c084fc"} />
          </View>
          <View>
            <Text style={s.cardTitle}>Overdraft Arbitrage</Text>
            <Text style={s.subHeader}>OD vs Premature FD Liquidation</Text>
          </View>
        </View>
        <View style={s.badge}>
          <Ionicons name="lock-open" size={12} color={isLight ? "#7e22ce" : "#d8b4fe"} />
          <Text style={s.badgeText}>90% OD Limit</Text>
        </View>
      </View>

      {/* Hero Arbitrage Saved */}
      <View style={s.heroBox}>
        <Text style={s.heroLabel}>ARBITRAGE SAVED BY NOT BREAKING FD</Text>
        <Text style={s.heroValue}>₹{report.netArbitrageSavingsInr.toLocaleString("en-IN")}</Text>
        <Text style={s.heroSub}>
          Collateral: ₹{(report.collateralFdValueInr / 100000).toFixed(0)}L FD earning uninterrupted 7.1%
        </Text>
      </View>

      {/* Comparison Grid */}
      <View style={s.compRow}>
        <View style={[s.compCol, s.compColRed]}>
          <Text style={[s.compColTitle, { color: isLight ? "#991b1b" : "#fca5a5" }]}>BREAK ENTIRE FD</Text>
          <Text style={[s.compColVal, { color: isLight ? "#991b1b" : "#f87171" }]}>
            -₹{report.breakFdCostInr.interestPenaltyLostOnFullDeposit.toLocaleString("en-IN")}
          </Text>
          <Text style={[s.compColSub, { color: isLight ? "#b91c1c" : "#fca5a5" }]}>
            1% retroactive clawback
          </Text>
        </View>
        <View style={[s.compCol, s.compColGreen]}>
          <Text style={[s.compColTitle, { color: isLight ? "#15803d" : "#86efac" }]}>OVERDRAFT ({durationDays} DAYS)</Text>
          <Text style={[s.compColVal, { color: isLight ? "#166534" : "#4ade80" }]}>
            ₹{report.netOverdraftEffectiveCostInr.toLocaleString("en-IN")} net
          </Text>
          <Text style={[s.compColSub, { color: isLight ? "#15803d" : "#86efac" }]}>
            Only 1% spread on used funds
          </Text>
        </View>
      </View>

      {/* Borrow Amount Chips */}
      <View style={s.chipsRow}>
        {BORROW_PRESETS.map((amt) => {
          const isActive = borrowAmount === amt;
          return (
            <Pressable
              key={amt}
              style={[s.chip, isActive && s.chipActive]}
              onPress={() => {
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setBorrowAmount(amt);
              }}
            >
              <Text style={[s.chipText, isActive && s.chipTextActive]}>
                ₹{(amt / 100000).toFixed(0)}L Needed
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Duration Chips */}
      <View style={s.chipsRow}>
        {DURATION_PRESETS.map((d) => {
          const isActive = durationDays === d;
          return (
            <Pressable
              key={d}
              style={[s.chip, isActive && s.chipActive]}
              onPress={() => {
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setDurationDays(d);
              }}
            >
              <Text style={[s.chipText, isActive && s.chipTextActive]}>{d} Days</Text>
            </Pressable>
          );
        })}
      </View>

      {/* Recommendation Banner */}
      <View style={s.recFooter}>
        <Ionicons name="sparkles" size={16} color={isLight ? "#166534" : "#86efac"} />
        <Text style={s.recText}>{report.recommendedAction}</Text>
      </View>
    </View>
  );
}

