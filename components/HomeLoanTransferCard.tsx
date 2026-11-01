import React, { useState, useMemo } from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/constants/theme";
import { calculateBalanceTransfer } from "@/lib/homeLoanBalanceTransfer";
import * as Haptics from "expo-haptics";

const LOAN_PRESETS = [3000000, 5000000, 7500000];

export function HomeLoanTransferCard() {
  const { colors, isLight } = useTheme();
  const [principal, setPrincipal] = useState<number>(5000000);
  const [currentRate, setCurrentRate] = useState<number>(9.25);
  const [newRate, setNewRate] = useState<number>(8.40);

  const report = useMemo(
    () =>
      calculateBalanceTransfer({
        outstandingPrincipalInr: principal,
        currentInterestRatePct: currentRate,
        remainingTenureMonths: 240,
        newOfferedRatePct: newRate,
      }),
    [principal, currentRate, newRate]
  );

  const s = useMemo(
    () =>
      StyleSheet.create({
        container: {
          backgroundColor: isLight ? "#ffffff" : "#141724",
          borderRadius: 20,
          padding: 18,
          marginBottom: 16,
          borderWidth: 1,
          borderColor: isLight ? "#c7d2fe" : "#4338ca",
          shadowColor: "#6366f1",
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
          backgroundColor: isLight ? "#e0e7ff" : "#312e81",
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
          backgroundColor: isLight ? "#e0e7ff" : "#312e81",
        },
        badgeText: {
          fontSize: 11,
          fontWeight: "800",
          color: isLight ? "#4338ca" : "#c7d2fe",
        },
        heroBox: {
          backgroundColor: isLight ? "#eef2ff" : "#1e1b4b",
          borderRadius: 14,
          padding: 14,
          alignItems: "center",
          marginBottom: 12,
          borderWidth: 1,
          borderColor: isLight ? "#c7d2fe" : "#3730a3",
        },
        heroLabel: {
          fontSize: 11,
          fontWeight: "700",
          color: isLight ? "#4338ca" : "#c7d2fe",
          marginBottom: 2,
        },
        heroValue: {
          fontSize: 24,
          fontWeight: "800",
          color: isLight ? "#312e81" : "#e0e7ff",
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
          backgroundColor: isLight ? "#f8fafc" : "#1c2033",
          padding: 10,
          borderRadius: 12,
          borderWidth: 1,
          borderColor: isLight ? "#e2e8f0" : "#2b3252",
        },
        compTitle: {
          fontSize: 10,
          fontWeight: "700",
          color: colors.secondary,
          marginBottom: 2,
        },
        compVal: {
          fontSize: 13,
          fontWeight: "800",
          color: colors.text,
        },
        compSub: {
          fontSize: 10,
          color: colors.secondary,
          marginTop: 2,
        },
        chipsRow: {
          flexDirection: "row",
          gap: 6,
          marginBottom: 12,
        },
        chip: {
          flex: 1,
          paddingVertical: 6,
          alignItems: "center",
          justifyContent: "center",
          borderRadius: 8,
          backgroundColor: isLight ? "#f1f5f9" : "#222742",
        },
        chipActive: {
          backgroundColor: isLight ? "#e0e7ff" : "#4338ca",
        },
        chipText: {
          fontSize: 11,
          fontWeight: "600",
          color: colors.secondary,
        },
        chipTextActive: {
          color: isLight ? "#4338ca" : "#ffffff",
          fontWeight: "800",
        },
        footerBanner: {
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
          backgroundColor: isLight ? "#f0fdf4" : "#022c22",
          padding: 10,
          borderRadius: 10,
        },
        footerText: {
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
            <Ionicons name="home" size={18} color={isLight ? "#4f46e5" : "#818cf8"} />
          </View>
          <View>
            <Text style={s.cardTitle}>Home Loan Transfer</Text>
            <Text style={s.subHeader}>Refinancing & Tenure Reducer</Text>
          </View>
        </View>
        <View style={s.badge}>
          <Ionicons name="arrow-down" size={12} color={isLight ? "#4338ca" : "#c7d2fe"} />
          <Text style={s.badgeText}>-{(currentRate - newRate).toFixed(2)}% Rate Cut</Text>
        </View>
      </View>

      {/* Hero Interest Saved */}
      <View style={s.heroBox}>
        <Text style={s.heroLabel}>TOTAL NET INTEREST SAVED</Text>
        <Text style={s.heroValue}>
          ₹{report.scenarioA_LowerEmi.netSavingsAfterSwitchingFeesInr.toLocaleString("en-IN")}
        </Text>
        <Text style={s.heroSub}>
          Save ₹{report.monthlyEmiSavingsInr.toLocaleString("en-IN")}/mo • Switching Fees: ₹{report.totalSwitchingChargesInr.toLocaleString("en-IN")} (Payback in {report.scenarioA_LowerEmi.paybackPeriodMonths} mos)
        </Text>
      </View>

      {/* Comparison Grid */}
      <View style={s.compRow}>
        <View style={s.compCol}>
          <Text style={s.compTitle}>OPTION A: LOWER EMI</Text>
          <Text style={s.compVal}>₹{report.newEmiInr.toLocaleString("en-IN")}/mo</Text>
          <Text style={s.compSub}>vs ₹{report.currentEmiInr.toLocaleString("en-IN")}</Text>
        </View>
        <View style={s.compCol}>
          <Text style={s.compTitle}>OPTION B: CUT TENURE</Text>
          <Text style={[s.compVal, { color: isLight ? "#059669" : "#34d399" }]}>
            -{report.scenarioB_TenureReductionKeepingEmiSame.tenureShortenedYears} Years
          </Text>
          <Text style={s.compSub}>Keeping EMI unchanged</Text>
        </View>
      </View>

      {/* Principal Presets */}
      <View style={s.chipsRow}>
        {LOAN_PRESETS.map((amt) => {
          const isActive = principal === amt;
          return (
            <Pressable
              key={amt}
              style={[s.chip, isActive && s.chipActive]}
              onPress={() => {
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setPrincipal(amt);
              }}
            >
              <Text style={[s.chipText, isActive && s.chipTextActive]}>
                ₹{(amt / 100000).toFixed(0)}L Loan
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={s.footerBanner}>
        <Ionicons name="sparkles" size={16} color={isLight ? "#166534" : "#86efac"} />
        <Text style={s.footerText}>{report.verdict}</Text>
      </View>
    </View>
  );
}

