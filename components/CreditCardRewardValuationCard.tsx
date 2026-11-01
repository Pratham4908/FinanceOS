import React, { useState, useMemo } from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/constants/theme";
import {
  calculateRewardValuation,
  SUPPORTED_CARDS,
} from "@/lib/creditCardRewardValuation";
import * as Haptics from "expo-haptics";

const POINTS_PRESETS = [10000, 25000, 50000, 100000];

export function CreditCardRewardValuationCard() {
  const { colors, isLight } = useTheme();
  const [selectedCardId, setSelectedCardId] = useState<string>("axis_atlas");
  const [points, setPoints] = useState<number>(25000);

  const report = useMemo(() => {
    return calculateRewardValuation(selectedCardId, points);
  }, [selectedCardId, points]);

  const s = useMemo(
    () =>
      StyleSheet.create({
        container: {
          backgroundColor: isLight ? "#ffffff" : "#14151a",
          borderRadius: 20,
          padding: 18,
          marginBottom: 16,
          borderWidth: 1,
          borderColor: isLight ? "#fef08a" : "#ca8a04",
          shadowColor: "#eab308",
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: isLight ? 0.1 : 0.25,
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
        arbitrageBadge: {
          flexDirection: "row",
          alignItems: "center",
          gap: 4,
          paddingHorizontal: 8,
          paddingVertical: 4,
          borderRadius: 10,
          backgroundColor: isLight ? "#fef08a" : "#854d0e",
        },
        arbitrageText: {
          fontSize: 11,
          fontWeight: "800",
          color: isLight ? "#854d0e" : "#fef08a",
        },
        cardTabRow: {
          flexDirection: "row",
          gap: 6,
          marginBottom: 12,
        },
        cardTab: {
          flex: 1,
          paddingVertical: 6,
          alignItems: "center",
          justifyContent: "center",
          borderRadius: 8,
          backgroundColor: isLight ? "#f1f5f9" : "#1f2937",
          borderWidth: 1,
          borderColor: "transparent",
        },
        cardTabActive: {
          backgroundColor: isLight ? "#fef9c3" : "#713f12",
          borderColor: isLight ? "#eab308" : "#facc15",
        },
        cardTabText: {
          fontSize: 10,
          fontWeight: "600",
          color: colors.secondary,
        },
        cardTabTextActive: {
          color: isLight ? "#854d0e" : "#fef08a",
          fontWeight: "800",
        },
        heroBox: {
          backgroundColor: isLight ? "#fefce8" : "#241906",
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
          color: isLight ? "#854d0e" : "#fde047",
          marginBottom: 2,
        },
        heroValue: {
          fontSize: 24,
          fontWeight: "800",
          color: isLight ? "#a16207" : "#fef08a",
        },
        heroSub: {
          fontSize: 11,
          color: colors.secondary,
          marginTop: 2,
        },
        comparisonGrid: {
          flexDirection: "row",
          gap: 6,
          marginBottom: 12,
        },
        compCol: {
          flex: 1,
          backgroundColor: isLight ? "#f8fafc" : "#1a202c",
          padding: 8,
          borderRadius: 10,
          alignItems: "center",
        },
        compColHighlight: {
          backgroundColor: isLight ? "#ecfdf5" : "#064e3b",
          borderWidth: 1,
          borderColor: isLight ? "#10b981" : "#34d399",
        },
        compLabel: {
          fontSize: 9,
          color: colors.secondary,
          fontWeight: "600",
          marginBottom: 4,
          textAlign: "center",
        },
        compVal: {
          fontSize: 11,
          fontWeight: "700",
          color: colors.text,
        },
        pointsLabel: {
          fontSize: 11,
          fontWeight: "700",
          color: colors.secondary,
          marginBottom: 6,
        },
        chipRow: {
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
          backgroundColor: isLight ? "#f1f5f9" : "#1e293b",
        },
        chipActive: {
          backgroundColor: isLight ? "#e0e7ff" : "#312e81",
        },
        chipText: {
          fontSize: 10,
          fontWeight: "600",
          color: colors.secondary,
        },
        chipTextActive: {
          color: isLight ? "#4338ca" : "#c7d2fe",
          fontWeight: "800",
        },
        recBanner: {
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
            <Ionicons name="card" size={18} color={isLight ? "#ca8a04" : "#facc15"} />
          </View>
          <View>
            <Text style={s.cardTitle}>Reward Points Arbitrage</Text>
            <Text style={s.subHeader}>Miles & Luxury Hotel Multiplier</Text>
          </View>
        </View>
        <View style={s.arbitrageBadge}>
          <Ionicons name="flash" size={12} color={isLight ? "#854d0e" : "#fef08a"} />
          <Text style={s.arbitrageText}>{report.arbitrageMultiplier}x Multiplier</Text>
        </View>
      </View>

      {/* Card Switcher Tabs */}
      <View style={s.cardTabRow}>
        {SUPPORTED_CARDS.map((c) => {
          const isActive = c.id === selectedCardId;
          return (
            <Pressable
              key={c.id}
              style={[s.cardTab, isActive && s.cardTabActive]}
              onPress={() => {
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setSelectedCardId(c.id);
              }}
            >
              <Text style={[s.cardTabText, isActive && s.cardTabTextActive]}>
                {c.name.split(" ")[1] || c.name}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Hero Peak Valuation */}
      <View style={s.heroBox}>
        <Text style={s.heroLabel}>MAXIMUM UNLOCKED VALUE</Text>
        <Text style={s.heroValue}>₹{report.optimalRedemptionValue.toLocaleString("en-IN")}</Text>
        <Text style={s.heroSub}>
          vs ₹{report.cashbackValue.toLocaleString("en-IN")} Statement Credit (+₹{report.arbitrageGainVsCashback.toLocaleString("en-IN")} Gain)
        </Text>
      </View>

      {/* 4-Way Comparison */}
      <View style={s.comparisonGrid}>
        <View style={s.compCol}>
          <Text style={s.compLabel}>Statement Credit</Text>
          <Text style={s.compVal}>₹{report.cashbackValue.toLocaleString("en-IN")}</Text>
        </View>
        <View style={s.compCol}>
          <Text style={s.compLabel}>Catalog / Vouchers</Text>
          <Text style={s.compVal}>₹{report.catalogValue.toLocaleString("en-IN")}</Text>
        </View>
        <View style={s.compCol}>
          <Text style={s.compLabel}>Airline Miles</Text>
          <Text style={s.compVal}>₹{report.airMilesValue.toLocaleString("en-IN")}</Text>
        </View>
        <View style={[s.compCol, s.compColHighlight]}>
          <Text style={[s.compLabel, { color: isLight ? "#166534" : "#86efac" }]}>Luxury Stays</Text>
          <Text style={[s.compVal, { color: isLight ? "#047857" : "#34d399" }]}>
            ₹{report.luxuryHotelValue.toLocaleString("en-IN")}
          </Text>
        </View>
      </View>

      {/* Preset Points Chips */}
      <Text style={s.pointsLabel}>{report.card.defaultPointName} Balance</Text>
      <View style={s.chipRow}>
        {POINTS_PRESETS.map((preset) => {
          const isActive = points === preset;
          return (
            <Pressable
              key={preset}
              style={[s.chip, isActive && s.chipActive]}
              onPress={() => {
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setPoints(preset);
              }}
            >
              <Text style={[s.chipText, isActive && s.chipTextActive]}>
                {(preset / 1000).toFixed(0)}k pts
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Dynamic Recommendation Banner */}
      <View style={s.recBanner}>
        <Ionicons name="sparkles" size={16} color={isLight ? "#166534" : "#86efac"} />
        <Text style={s.recText}>{report.recommendation}</Text>
      </View>
    </View>
  );
}
