import React, { useState, useMemo } from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/constants/theme";
import { calculateSavingsOptimization } from "@/lib/savingsTierOptimizer";
import * as Haptics from "expo-haptics";

const BALANCE_PRESETS = [200000, 500000, 1000000, 2000000];

export function HighYieldSavingsCard() {
  const { colors, isLight } = useTheme();
  const [balance, setBalance] = useState<number>(1000000);

  const report = useMemo(() => {
    return calculateSavingsOptimization(balance);
  }, [balance]);

  const s = useMemo(
    () =>
      StyleSheet.create({
        container: {
          backgroundColor: isLight ? "#ffffff" : "#111827",
          borderRadius: 20,
          padding: 18,
          marginBottom: 16,
          borderWidth: 1,
          borderColor: isLight ? "#bfdbfe" : "#1d4ed8",
          shadowColor: "#2563eb",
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
          backgroundColor: isLight ? "#eff6ff" : "#1e3a8a",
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
          backgroundColor: isLight ? "#dbeafe" : "#1e3a8a",
        },
        badgeText: {
          fontSize: 11,
          fontWeight: "800",
          color: isLight ? "#1d4ed8" : "#93c5fd",
        },
        heroBox: {
          backgroundColor: isLight ? "#f0f9ff" : "#082f49",
          borderRadius: 14,
          padding: 14,
          alignItems: "center",
          marginBottom: 12,
          borderWidth: 1,
          borderColor: isLight ? "#bae6fd" : "#0369a1",
        },
        heroLabel: {
          fontSize: 11,
          fontWeight: "700",
          color: isLight ? "#0284c7" : "#38bdf8",
          marginBottom: 2,
        },
        heroValue: {
          fontSize: 24,
          fontWeight: "800",
          color: isLight ? "#0369a1" : "#7dd3fc",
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
          backgroundColor: isLight ? "#f8fafc" : "#1f2937",
          padding: 10,
          borderRadius: 12,
          borderWidth: 1,
          borderColor: isLight ? "#e2e8f0" : "#374151",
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
          marginBottom: 12,
        },
        chip: {
          flex: 1,
          paddingVertical: 6,
          alignItems: "center",
          justifyContent: "center",
          borderRadius: 8,
          backgroundColor: isLight ? "#f1f5f9" : "#1f2937",
        },
        chipActive: {
          backgroundColor: isLight ? "#dbeafe" : "#1e40af",
        },
        chipText: {
          fontSize: 11,
          fontWeight: "600",
          color: colors.secondary,
        },
        chipTextActive: {
          color: isLight ? "#1d4ed8" : "#ffffff",
          fontWeight: "800",
        },
        taxFooter: {
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
          backgroundColor: isLight ? "#f8fafc" : "#1f2937",
          padding: 10,
          borderRadius: 10,
        },
        taxText: {
          flex: 1,
          fontSize: 11,
          color: colors.text,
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
            <Ionicons name="wallet" size={18} color={isLight ? "#2563eb" : "#60a5fa"} />
          </View>
          <View>
            <Text style={s.cardTitle}>High-Yield Savings Radar</Text>
            <Text style={s.subHeader}>Tiered Bank Slabs vs 3% Legacy</Text>
          </View>
        </View>
        <View style={s.badge}>
          <Ionicons name="trending-up" size={12} color={isLight ? "#1d4ed8" : "#93c5fd"} />
          <Text style={s.badgeText}>{report.effectiveBlendedApyPct}% Blended APY</Text>
        </View>
      </View>

      {/* Hero Arbitrage */}
      <View style={s.heroBox}>
        <Text style={s.heroLabel}>ANNUAL INTEREST GAIN VS BIG 4 BANKS</Text>
        <Text style={s.heroValue}>+₹{report.annualInterestArbitrageGainInr.toLocaleString("en-IN")}/yr</Text>
        <Text style={s.heroSub}>
          ₹{report.highYieldBankAnnualInterestInr.toLocaleString("en-IN")} vs ₹{report.traditionalBankAnnualInterestInr.toLocaleString("en-IN")} Traditional 3% Bank
        </Text>
      </View>

      {/* Comparison Grid */}
      <View style={s.compRow}>
        <View style={s.compCol}>
          <Text style={s.compColTitle}>TRADITIONAL (3.0%)</Text>
          <Text style={s.compColVal}>₹{report.traditionalBankAnnualInterestInr.toLocaleString("en-IN")}</Text>
          <Text style={s.compColSub}>SBI / HDFC / ICICI</Text>
        </View>
        <View style={[s.compCol, s.compColGreen]}>
          <Text style={[s.compColTitle, { color: isLight ? "#15803d" : "#86efac" }]}>PROGRESSIVE SLABS</Text>
          <Text style={[s.compColVal, { color: isLight ? "#166534" : "#4ade80" }]}>
            ₹{report.highYieldBankAnnualInterestInr.toLocaleString("en-IN")}
          </Text>
          <Text style={[s.compColSub, { color: isLight ? "#15803d" : "#86efac" }]}>
            IDFC / AU / Equitas (up to 7.25%)
          </Text>
        </View>
      </View>

      {/* Balance Presets */}
      <View style={s.chipsRow}>
        {BALANCE_PRESETS.map((amt) => {
          const isActive = balance === amt;
          return (
            <Pressable
              key={amt}
              style={[s.chip, isActive && s.chipActive]}
              onPress={() => {
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setBalance(amt);
              }}
            >
              <Text style={[s.chipText, isActive && s.chipTextActive]}>
                ₹{(amt / 100000).toFixed(0)} Lakhs
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* 80TTA Exemption Banner */}
      <View style={s.taxFooter}>
        <Ionicons name="receipt-outline" size={16} color={isLight ? "#2563eb" : "#60a5fa"} />
        <Text style={s.taxText}>
          🛡️ First ₹{report.section80ttaExemptionInr.toLocaleString("en-IN")} of savings interest is 100% Tax-Free under Section 80TTA!
        </Text>
      </View>
    </View>
  );
}

