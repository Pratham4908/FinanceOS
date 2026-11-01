import React, { useState, useMemo } from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/constants/theme";
import { calculateGoldFormatComparison } from "@/lib/goldComparisonMatrix";
import * as Haptics from "expo-haptics";

const AMOUNT_PRESETS = [100000, 300000, 500000, 1000000];

export function GoldComparisonCard() {
  const { colors, isLight } = useTheme();
  const [investmentAmount, setInvestmentAmount] = useState<number>(500000);

  const report = useMemo(() => calculateGoldFormatComparison(investmentAmount, 8, 9.0), [investmentAmount]);

  const sgb = report.formats.find((f) => f.format === "sgb")!;
  const physical = report.formats.find((f) => f.format === "physical_gold")!;
  const etf = report.formats.find((f) => f.format === "gold_etf")!;

  const s = useMemo(
    () =>
      StyleSheet.create({
        container: {
          backgroundColor: isLight ? "#ffffff" : "#1a1813",
          borderRadius: 20,
          padding: 18,
          marginBottom: 16,
          borderWidth: 1,
          borderColor: isLight ? "#fef08a" : "#a16207",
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
          backgroundColor: isLight ? "#fefce8" : "#2f2005",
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
        compRow: {
          flexDirection: "row",
          gap: 6,
          marginBottom: 12,
        },
        compCol: {
          flex: 1,
          backgroundColor: isLight ? "#f8fafc" : "#24201a",
          padding: 8,
          borderRadius: 10,
          alignItems: "center",
        },
        compColHighlight: {
          backgroundColor: isLight ? "#fefce8" : "#3d2a07",
          borderWidth: 1,
          borderColor: isLight ? "#eab308" : "#facc15",
        },
        compTitle: {
          fontSize: 9,
          fontWeight: "700",
          color: colors.secondary,
          marginBottom: 2,
        },
        compVal: {
          fontSize: 12,
          fontWeight: "800",
          color: colors.text,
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
          backgroundColor: isLight ? "#f1f5f9" : "#26221c",
        },
        chipActive: {
          backgroundColor: isLight ? "#fef08a" : "#713f12",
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
            <Ionicons name="sparkles" size={18} color={isLight ? "#ca8a04" : "#facc15"} />
          </View>
          <View>
            <Text style={s.cardTitle}>Gold 4-Way Compass</Text>
            <Text style={s.subHeader}>SGB vs Physical vs ETF vs Digital</Text>
          </View>
        </View>
        <View style={s.badge}>
          <Ionicons name="trophy" size={12} color={isLight ? "#854d0e" : "#fef08a"} />
          <Text style={s.badgeText}>SGB: 100% Tax-Free</Text>
        </View>
      </View>

      {/* Hero SGB Ending Wealth */}
      <View style={s.heroBox}>
        <Text style={s.heroLabel}>8-YEAR SOVEREIGN GOLD BOND (SGB) WEALTH</Text>
        <Text style={s.heroValue}>₹{sgb.projectedEndingWealthInr.toLocaleString("en-IN")}</Text>
        <Text style={s.heroSub}>
          +₹{report.sgbAlphaOverPhysicalInr.toLocaleString("en-IN")} extra wealth vs Physical (+2.5%/yr coupon + 0% tax)
        </Text>
      </View>

      {/* 3-Way Grid */}
      <View style={s.compRow}>
        <View style={s.compCol}>
          <Text style={s.compTitle}>PHYSICAL GOLD</Text>
          <Text style={s.compVal}>₹{(physical.projectedEndingWealthInr / 100000).toFixed(1)}L</Text>
        </View>
        <View style={s.compCol}>
          <Text style={s.compTitle}>GOLD ETF (DEMAT)</Text>
          <Text style={s.compVal}>₹{(etf.projectedEndingWealthInr / 100000).toFixed(1)}L</Text>
        </View>
        <View style={[s.compCol, s.compColHighlight]}>
          <Text style={[s.compTitle, { color: isLight ? "#854d0e" : "#fef08a" }]}>SGB (RBI)</Text>
          <Text style={[s.compVal, { color: isLight ? "#a16207" : "#fef08a" }]}>
            ₹{(sgb.projectedEndingWealthInr / 100000).toFixed(1)}L
          </Text>
        </View>
      </View>

      {/* Amount Presets */}
      <View style={s.chipsRow}>
        {AMOUNT_PRESETS.map((amt) => {
          const isActive = investmentAmount === amt;
          return (
            <Pressable
              key={amt}
              style={[s.chip, isActive && s.chipActive]}
              onPress={() => {
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setInvestmentAmount(amt);
              }}
            >
              <Text style={[s.chipText, isActive && s.chipTextActive]}>
                ₹{(amt / 100000).toFixed(0)} Lakhs
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={s.footerBanner}>
        <Ionicons name="checkmark-circle" size={16} color={isLight ? "#166534" : "#86efac"} />
        <Text style={s.footerText}>{report.bestFormatVerdict}</Text>
      </View>
    </View>
  );
}

