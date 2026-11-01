import React, { useState, useMemo } from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/constants/theme";
import { calculateDirectVsRegularMf } from "@/lib/directVsRegularMf";
import * as Haptics from "expo-haptics";

const SIP_PRESETS = [10000, 20000, 35000, 50000];

export function DirectVsRegularMfCard() {
  const { colors, isLight } = useTheme();
  const [sip, setSip] = useState<number>(20000);

  const report = useMemo(
    () =>
      calculateDirectVsRegularMf({
        monthlySipInr: sip,
        tenureYears: 20,
        underlyingGrossReturnCagrPct: 13.0,
      }),
    [sip]
  );

  const s = useMemo(
    () =>
      StyleSheet.create({
        container: {
          backgroundColor: isLight ? "#ffffff" : "#17141f",
          borderRadius: 20,
          padding: 18,
          marginBottom: 16,
          borderWidth: 1,
          borderColor: isLight ? "#ddd6fe" : "#6d28d9",
          shadowColor: "#8b5cf6",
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
          backgroundColor: isLight ? "#f5f3ff" : "#4c1d95",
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
          backgroundColor: isLight ? "#ede9fe" : "#5b21b6",
        },
        badgeText: {
          fontSize: 11,
          fontWeight: "800",
          color: isLight ? "#6d28d9" : "#c4b5fd",
        },
        heroBox: {
          backgroundColor: isLight ? "#faf5ff" : "#2c114f",
          borderRadius: 14,
          padding: 14,
          alignItems: "center",
          marginBottom: 12,
          borderWidth: 1,
          borderColor: isLight ? "#ddd6fe" : "#6d28d9",
        },
        heroLabel: {
          fontSize: 11,
          fontWeight: "700",
          color: isLight ? "#6d28d9" : "#c4b5fd",
          marginBottom: 2,
        },
        heroValue: {
          fontSize: 24,
          fontWeight: "800",
          color: isLight ? "#5b21b6" : "#ddd6fe",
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
          backgroundColor: isLight ? "#f8fafc" : "#211d2c",
          padding: 10,
          borderRadius: 12,
          borderWidth: 1,
          borderColor: isLight ? "#e2e8f0" : "#322944",
        },
        compColGreen: {
          backgroundColor: isLight ? "#f0fdf4" : "#064e3b",
          borderColor: isLight ? "#86efac" : "#059669",
        },
        compTitle: {
          fontSize: 10,
          fontWeight: "700",
          color: colors.secondary,
          marginBottom: 2,
        },
        compVal: {
          fontSize: 14,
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
          backgroundColor: isLight ? "#f1f5f9" : "#241e33",
        },
        chipActive: {
          backgroundColor: isLight ? "#ede9fe" : "#6d28d9",
        },
        chipText: {
          fontSize: 11,
          fontWeight: "600",
          color: colors.secondary,
        },
        chipTextActive: {
          color: isLight ? "#6d28d9" : "#ffffff",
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
            <Ionicons name="pie-chart" size={18} color={isLight ? "#7c3aed" : "#a78bfa"} />
          </View>
          <View>
            <Text style={s.cardTitle}>Direct vs Regular MFs</Text>
            <Text style={s.subHeader}>Hidden 1% Commission Clawback</Text>
          </View>
        </View>
        <View style={s.badge}>
          <Ionicons name="flash" size={12} color={isLight ? "#6d28d9" : "#c4b5fd"} />
          <Text style={s.badgeText}>Save 1.0% / yr</Text>
        </View>
      </View>

      {/* Hero Wealth Recovered */}
      <View style={s.heroBox}>
        <Text style={s.heroLabel}>COMMISSION WEALTH RECOVERED IN DIRECT PLAN</Text>
        <Text style={s.heroValue}>+₹{report.distributorCommissionWealthLostInr.toLocaleString("en-IN")}</Text>
        <Text style={s.heroSub}>
          Recover {report.wealthLostPercentage}% of your total wealth over 20 years
        </Text>
      </View>

      {/* Comparison Grid */}
      <View style={s.compRow}>
        <View style={s.compCol}>
          <Text style={s.compTitle}>REGULAR PLAN (BROKER)</Text>
          <Text style={s.compVal}>₹{(report.regularPlanCorpusInr / 10000000).toFixed(2)} Cr</Text>
          <Text style={s.compSub}>{report.regularPlanCagrNetPct}% net CAGR</Text>
        </View>
        <View style={[s.compCol, s.compColGreen]}>
          <Text style={[s.compTitle, { color: isLight ? "#15803d" : "#86efac" }]}>DIRECT PLAN (ZERO COMM)</Text>
          <Text style={[s.compVal, { color: isLight ? "#166534" : "#4ade80" }]}>
            ₹{(report.directPlanCorpusInr / 10000000).toFixed(2)} Cr
          </Text>
          <Text style={[s.compSub, { color: isLight ? "#15803d" : "#86efac" }]}>
            {report.directPlanCagrNetPct}% net CAGR
          </Text>
        </View>
      </View>

      {/* SIP Presets */}
      <View style={s.chipsRow}>
        {SIP_PRESETS.map((amt) => {
          const isActive = sip === amt;
          return (
            <Pressable
              key={amt}
              style={[s.chip, isActive && s.chipActive]}
              onPress={() => {
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setSip(amt);
              }}
            >
              <Text style={[s.chipText, isActive && s.chipTextActive]}>
                ₹{(amt / 1000).toFixed(0)}k/mo
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={s.footerBanner}>
        <Ionicons name="shield-checkmark" size={16} color={isLight ? "#166534" : "#86efac"} />
        <Text style={s.footerText}>{report.recommendation}</Text>
      </View>
    </View>
  );
}

