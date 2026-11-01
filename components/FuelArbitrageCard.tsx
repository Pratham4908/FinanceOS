import React, { useState, useMemo } from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/constants/theme";
import { calculateFuelArbitrage } from "@/lib/fuelCostArbitrage";
import * as Haptics from "expo-haptics";

const COMMUTE_PRESETS = [20, 35, 50, 80];

export function FuelArbitrageCard() {
  const { colors, isLight } = useTheme();
  const [dailyKm, setDailyKm] = useState<number>(35);

  const report = useMemo(() => {
    return calculateFuelArbitrage({ dailyKm });
  }, [dailyKm]);

  const s = useMemo(
    () =>
      StyleSheet.create({
        container: {
          backgroundColor: isLight ? "#ffffff" : "#0d1a16",
          borderRadius: 20,
          padding: 18,
          marginBottom: 16,
          borderWidth: 1,
          borderColor: isLight ? "#bbf7d0" : "#059669",
          shadowColor: "#10b981",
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
          backgroundColor: isLight ? "#ecfdf5" : "#064e3b",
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
        savingsBadge: {
          flexDirection: "row",
          alignItems: "center",
          gap: 4,
          paddingHorizontal: 8,
          paddingVertical: 4,
          borderRadius: 10,
          backgroundColor: isLight ? "#dcfce7" : "#064e3b",
        },
        savingsText: {
          fontSize: 11,
          fontWeight: "800",
          color: isLight ? "#166534" : "#4ade80",
        },
        heroBox: {
          backgroundColor: isLight ? "#f0fdf4" : "#022c22",
          borderRadius: 14,
          padding: 14,
          alignItems: "center",
          marginBottom: 12,
          borderWidth: 1,
          borderColor: isLight ? "#86efac" : "#065f46",
        },
        heroLabel: {
          fontSize: 11,
          fontWeight: "700",
          color: isLight ? "#15803d" : "#86efac",
          marginBottom: 2,
        },
        heroValue: {
          fontSize: 24,
          fontWeight: "800",
          color: isLight ? "#166534" : "#4ade80",
        },
        heroSub: {
          fontSize: 11,
          color: colors.secondary,
          marginTop: 2,
        },
        rateGrid: {
          flexDirection: "row",
          gap: 8,
          marginBottom: 12,
        },
        rateCol: {
          flex: 1,
          backgroundColor: isLight ? "#f8fafc" : "#16221d",
          padding: 10,
          borderRadius: 12,
          borderWidth: 1,
          borderColor: isLight ? "#e2e8f0" : "#1e382d",
        },
        rateColGreen: {
          backgroundColor: isLight ? "#f0fdf4" : "#052e22",
          borderColor: isLight ? "#86efac" : "#10b981",
        },
        rateTitle: {
          fontSize: 10,
          fontWeight: "700",
          color: colors.secondary,
          marginBottom: 2,
        },
        ratePerKm: {
          fontSize: 15,
          fontWeight: "800",
          color: colors.text,
        },
        rateDetail: {
          fontSize: 10,
          color: colors.secondary,
          marginTop: 2,
        },
        chipLabel: {
          fontSize: 11,
          fontWeight: "700",
          color: colors.secondary,
          marginBottom: 6,
        },
        chipRow: {
          flexDirection: "row",
          gap: 6,
          marginBottom: 12,
        },
        chip: {
          flex: 1,
          paddingVertical: 7,
          alignItems: "center",
          justifyContent: "center",
          borderRadius: 10,
          backgroundColor: isLight ? "#f1f5f9" : "#192c24",
        },
        chipActive: {
          backgroundColor: isLight ? "#dcfce7" : "#065f46",
        },
        chipText: {
          fontSize: 11,
          fontWeight: "600",
          color: colors.secondary,
        },
        chipTextActive: {
          color: isLight ? "#166534" : "#86efac",
          fontWeight: "800",
        },
        ecoBanner: {
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
          backgroundColor: isLight ? "#eff6ff" : "#172554",
          padding: 10,
          borderRadius: 10,
        },
        ecoText: {
          flex: 1,
          fontSize: 11,
          color: isLight ? "#1e40af" : "#93c5fd",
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
            <Ionicons name="speedometer" size={18} color={isLight ? "#059669" : "#34d399"} />
          </View>
          <View>
            <Text style={s.cardTitle}>EV vs Fuel Arbitrage</Text>
            <Text style={s.subHeader}>Running Cost & Commute Savings</Text>
          </View>
        </View>
        <View style={s.savingsBadge}>
          <Ionicons name="flash" size={12} color={isLight ? "#166534" : "#4ade80"} />
          <Text style={s.savingsText}>{report.savingsPercentage}% Cheaper</Text>
        </View>
      </View>

      {/* Hero Savings */}
      <View style={s.heroBox}>
        <Text style={s.heroLabel}>ANNUAL RUNNING COST SAVINGS</Text>
        <Text style={s.heroValue}>₹{report.annualFuelSavingsInr.toLocaleString("en-IN")}/yr</Text>
        <Text style={s.heroSub}>
          Save ₹{report.monthlyFuelSavingsInr.toLocaleString("en-IN")}/mo • EV Payback: ~{report.evPaybackPeriodYears} years
        </Text>
      </View>

      {/* Petrol vs EV Cost Comparison */}
      <View style={s.rateGrid}>
        <View style={s.rateCol}>
          <Text style={s.rateTitle}>PETROL (ICE)</Text>
          <Text style={s.ratePerKm}>₹{report.petrolCostPerKmInr} / km</Text>
          <Text style={s.rateDetail}>₹{report.petrolMonthlyCostInr.toLocaleString("en-IN")} / mo</Text>
        </View>
        <View style={[s.rateCol, s.rateColGreen]}>
          <Text style={[s.rateTitle, { color: isLight ? "#166534" : "#86efac" }]}>ELECTRIC (EV)</Text>
          <Text style={[s.ratePerKm, { color: isLight ? "#047857" : "#34d399" }]}>
            ₹{report.evCostPerKmInr} / km
          </Text>
          <Text style={[s.rateDetail, { color: isLight ? "#166534" : "#86efac" }]}>
            ₹{report.evMonthlyCostInr.toLocaleString("en-IN")} / mo
          </Text>
        </View>
      </View>

      {/* Commute Chips */}
      <Text style={s.chipLabel}>Daily Round-Trip Distance</Text>
      <View style={s.chipRow}>
        {COMMUTE_PRESETS.map((km) => {
          const isActive = dailyKm === km;
          return (
            <Pressable
              key={km}
              style={[s.chip, isActive && s.chipActive]}
              onPress={() => {
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setDailyKm(km);
              }}
            >
              <Text style={[s.chipText, isActive && s.chipTextActive]}>{km} km/day</Text>
            </Pressable>
          );
        })}
      </View>

      {/* Environmental Offset Banner */}
      <View style={s.ecoBanner}>
        <Ionicons name="leaf" size={16} color={isLight ? "#1e40af" : "#93c5fd"} />
        <Text style={s.ecoText}>
          🌱 Eliminates ~{report.annualCo2SavedKg.toLocaleString("en-IN")} kg of CO₂ tailpipe emissions yearly ({report.annualDistanceKm.toLocaleString("en-IN")} km driven).
        </Text>
      </View>
    </View>
  );
}
