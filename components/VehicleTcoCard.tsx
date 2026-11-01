import React, { useState, useMemo } from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/constants/theme";
import { calculateVehicleTco } from "@/lib/vehicleTcoCalculator";
import * as Haptics from "expo-haptics";

const PRICE_PRESETS = [800000, 1400000, 2200000];

export function VehicleTcoCard() {
  const { colors, isLight } = useTheme();
  const [exShowroomPrice, setExShowroomPrice] = useState<number>(1400000);
  const [fuelType, setFuelType] = useState<"petrol" | "diesel" | "ev">("petrol");

  const report = useMemo(
    () =>
      calculateVehicleTco({
        exShowroomPriceInr: exShowroomPrice,
        fuelType,
        annualDistanceKm: 12000,
        loanFinanced: false,
      }),
    [exShowroomPrice, fuelType]
  );

  const s = useMemo(
    () =>
      StyleSheet.create({
        container: {
          backgroundColor: isLight ? "#ffffff" : "#17181f",
          borderRadius: 20,
          padding: 18,
          marginBottom: 16,
          borderWidth: 1,
          borderColor: isLight ? "#e2e8f0" : "#3b4252",
          shadowColor: "#64748b",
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
          backgroundColor: isLight ? "#f1f5f9" : "#2e3440",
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
          backgroundColor: isLight ? "#f1f5f9" : "#2e3440",
        },
        badgeText: {
          fontSize: 11,
          fontWeight: "800",
          color: colors.text,
        },
        heroBox: {
          backgroundColor: isLight ? "#f8fafc" : "#222733",
          borderRadius: 14,
          padding: 14,
          alignItems: "center",
          marginBottom: 12,
          borderWidth: 1,
          borderColor: isLight ? "#cbd5e1" : "#434c5e",
        },
        heroLabel: {
          fontSize: 11,
          fontWeight: "700",
          color: colors.secondary,
          marginBottom: 2,
        },
        heroValue: {
          fontSize: 24,
          fontWeight: "800",
          color: isLight ? "#0f172a" : "#eceff4",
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
          backgroundColor: isLight ? "#f8fafc" : "#1e222d",
          padding: 10,
          borderRadius: 12,
          borderWidth: 1,
          borderColor: isLight ? "#e2e8f0" : "#2e3440",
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
        fuelTabRow: {
          flexDirection: "row",
          gap: 6,
          marginBottom: 10,
        },
        fuelTab: {
          flex: 1,
          paddingVertical: 6,
          alignItems: "center",
          justifyContent: "center",
          borderRadius: 8,
          backgroundColor: isLight ? "#f1f5f9" : "#222733",
        },
        fuelTabActive: {
          backgroundColor: isLight ? "#e2e8f0" : "#4c566a",
        },
        fuelTabText: {
          fontSize: 11,
          fontWeight: "600",
          color: colors.secondary,
        },
        fuelTabTextActive: {
          color: colors.text,
          fontWeight: "800",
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
          backgroundColor: isLight ? "#f1f5f9" : "#222733",
        },
        chipActive: {
          backgroundColor: isLight ? "#cbd5e1" : "#434c5e",
        },
        chipText: {
          fontSize: 11,
          fontWeight: "600",
          color: colors.secondary,
        },
        chipTextActive: {
          color: colors.text,
          fontWeight: "800",
        },
      }),
    [colors, isLight]
  );

  return (
    <View style={s.container}>
      <View style={s.headerRow}>
        <View style={s.titleContainer}>
          <View style={s.iconBubble}>
            <Ionicons name="car" size={18} color={colors.text} />
          </View>
          <View>
            <Text style={s.cardTitle}>Vehicle 5-Year TCO</Text>
            <Text style={s.subHeader}>True Depreciation & Cost per Km</Text>
          </View>
        </View>
        <View style={s.badge}>
          <Ionicons name="speedometer-outline" size={12} color={colors.text} />
          <Text style={s.badgeText}>₹{report.trueAllInclusiveCostPerKmInr} / km</Text>
        </View>
      </View>

      {/* Hero Monthly Ownership Cost */}
      <View style={s.heroBox}>
        <Text style={s.heroLabel}>TRUE MONTHLY OWNERSHIP COST</Text>
        <Text style={s.heroValue}>₹{report.trueMonthlyOwnershipCostInr.toLocaleString("en-IN")}/mo</Text>
        <Text style={s.heroSub}>
          5-Year Total Cost: ₹{report.totalCostOfOwnershipInr.toLocaleString("en-IN")} (All-Inclusive)
        </Text>
      </View>

      {/* Fuel Switcher */}
      <View style={s.fuelTabRow}>
        {(["petrol", "diesel", "ev"] as const).map((type) => {
          const isActive = fuelType === type;
          return (
            <Pressable
              key={type}
              style={[s.fuelTab, isActive && s.fuelTabActive]}
              onPress={() => {
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setFuelType(type);
              }}
            >
              <Text style={[s.fuelTabText, isActive && s.fuelTabTextActive]}>
                {type.toUpperCase()}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Comparison Grid */}
      <View style={s.compRow}>
        <View style={s.compCol}>
          <Text style={s.compTitle}>5-YR DEPRECIATION</Text>
          <Text style={s.compVal}>₹{(report.totalFiveYearDepreciationLossInr / 100000).toFixed(1)}L</Text>
          <Text style={s.compSub}>Resale: ₹{(report.projectedResaleValueInr / 100000).toFixed(1)}L (50%)</Text>
        </View>
        <View style={s.compCol}>
          <Text style={s.compTitle}>FUEL & TYRES</Text>
          <Text style={s.compVal}>
            ₹{((report.fiveYearFuelOrChargingCostInr + report.fiveYearMaintenanceAndTyresInr) / 100000).toFixed(1)}L
          </Text>
          <Text style={s.compSub}>60,000 km driven</Text>
        </View>
      </View>

      {/* Price Presets */}
      <View style={s.chipsRow}>
        {PRICE_PRESETS.map((p) => {
          const isActive = exShowroomPrice === p;
          return (
            <Pressable
              key={p}
              style={[s.chip, isActive && s.chipActive]}
              onPress={() => {
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setExShowroomPrice(p);
              }}
            >
              <Text style={[s.chipText, isActive && s.chipTextActive]}>
                ₹{(p / 100000).toFixed(0)} Lakhs Ex-Showroom
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

