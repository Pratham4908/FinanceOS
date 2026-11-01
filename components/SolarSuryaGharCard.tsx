import React, { useState, useMemo } from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/constants/theme";
import { calculateSolarRooftopRoi, PM_SURYA_GHAR_MAX_SUBSIDY } from "@/lib/solarRooftopCalculator";
import * as Haptics from "expo-haptics";

const BILL_PRESETS = [1500, 2500, 3500, 5000];

export function SolarSuryaGharCard() {
  const { colors, isLight } = useTheme();
  const [bill, setBill] = useState<number>(3500);

  const report = useMemo(() => calculateSolarRooftopRoi({ monthlyElectricityBillInr: bill }), [bill]);

  const s = useMemo(
    () =>
      StyleSheet.create({
        container: {
          backgroundColor: isLight ? "#ffffff" : "#171a14",
          borderRadius: 20,
          padding: 18,
          marginBottom: 16,
          borderWidth: 1,
          borderColor: isLight ? "#fef08a" : "#854d0e",
          shadowColor: "#eab308",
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
          backgroundColor: isLight ? "#fef9c3" : "#713f12",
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
          backgroundColor: isLight ? "#fef08a" : "#713f12",
        },
        badgeText: {
          fontSize: 11,
          fontWeight: "800",
          color: isLight ? "#854d0e" : "#fef08a",
        },
        heroBox: {
          backgroundColor: isLight ? "#fefce8" : "#2e2106",
          borderRadius: 14,
          padding: 14,
          alignItems: "center",
          marginBottom: 12,
          borderWidth: 1,
          borderColor: isLight ? "#fde047" : "#854d0e",
        },
        heroLabel: {
          fontSize: 11,
          fontWeight: "700",
          color: isLight ? "#854d0e" : "#fef08a",
          marginBottom: 2,
        },
        heroValue: {
          fontSize: 24,
          fontWeight: "800",
          color: isLight ? "#a16207" : "#fde047",
        },
        heroSub: {
          fontSize: 11,
          color: colors.secondary,
          marginTop: 2,
        },
        statsRow: {
          flexDirection: "row",
          gap: 8,
          marginBottom: 12,
        },
        statBox: {
          flex: 1,
          backgroundColor: isLight ? "#f8fafc" : "#1f2218",
          padding: 10,
          borderRadius: 12,
          borderWidth: 1,
          borderColor: isLight ? "#e2e8f0" : "#2c3321",
        },
        statBoxLabel: {
          fontSize: 10,
          color: colors.secondary,
          fontWeight: "600",
          marginBottom: 2,
        },
        statBoxVal: {
          fontSize: 13,
          fontWeight: "700",
          color: colors.text,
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
          backgroundColor: isLight ? "#f1f5f9" : "#24291e",
        },
        chipActive: {
          backgroundColor: isLight ? "#fef9c3" : "#713f12",
        },
        chipText: {
          fontSize: 11,
          fontWeight: "600",
          color: colors.secondary,
        },
        chipTextActive: {
          color: isLight ? "#854d0e" : "#fef08a",
          fontWeight: "800",
        },
        ecoFooter: {
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
          backgroundColor: isLight ? "#f0fdf4" : "#022c22",
          padding: 10,
          borderRadius: 10,
        },
        ecoText: {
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
            <Ionicons name="sunny" size={18} color={isLight ? "#ca8a04" : "#facc15"} />
          </View>
          <View>
            <Text style={s.cardTitle}>PM Surya Ghar Solar ROI</Text>
            <Text style={s.subHeader}>Muft Bijli Rooftop Subsidy Vault</Text>
          </View>
        </View>
        <View style={s.badge}>
          <Ionicons name="gift" size={12} color={isLight ? "#854d0e" : "#fef08a"} />
          <Text style={s.badgeText}>₹{(report.pmSuryaGharSubsidyInr / 1000).toFixed(0)}k Subsidy</Text>
        </View>
      </View>

      {/* Hero 25-Year Net Savings */}
      <View style={s.heroBox}>
        <Text style={s.heroLabel}>25-YEAR NET ELECTRICITY SAVINGS</Text>
        <Text style={s.heroValue}>₹{report.twentyFiveYearNetSavingsInr.toLocaleString("en-IN")}</Text>
        <Text style={s.heroSub}>
          Payback in {report.paybackPeriodYears} years • System Size: {report.recommendedCapacityKw} kW Rooftop
        </Text>
      </View>

      {/* Stats Row */}
      <View style={s.statsRow}>
        <View style={s.statBox}>
          <Text style={s.statBoxLabel}>Net Investment</Text>
          <Text style={s.statBoxVal}>₹{(report.netInvestmentAfterSubsidyInr / 1000).toFixed(0)}k</Text>
        </View>
        <View style={s.statBox}>
          <Text style={s.statBoxLabel}>Annual Savings</Text>
          <Text style={s.statBoxVal}>₹{(report.annualSavingsInr / 1000).toFixed(0)}k/yr</Text>
        </View>
        <View style={s.statBox}>
          <Text style={s.statBoxLabel}>Lifetime ROI</Text>
          <Text style={s.statBoxVal}>{report.roiPercentage}%</Text>
        </View>
      </View>

      {/* Bill Presets */}
      <View style={s.chipsRow}>
        {BILL_PRESETS.map((b) => {
          const isActive = bill === b;
          return (
            <Pressable
              key={b}
              style={[s.chip, isActive && s.chipActive]}
              onPress={() => {
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setBill(b);
              }}
            >
              <Text style={[s.chipText, isActive && s.chipTextActive]}>
                ₹{(b / 1000).toFixed(1)}k/mo
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Eco Footer */}
      <View style={s.ecoFooter}>
        <Ionicons name="leaf" size={16} color={isLight ? "#166534" : "#86efac"} />
        <Text style={s.ecoText}>
          🌱 Eliminates ~{report.annualCo2OffsetTonnes} tonnes CO₂ yearly ({report.monthlyUnitsGenerated} clean units/mo).
        </Text>
      </View>
    </View>
  );
}

