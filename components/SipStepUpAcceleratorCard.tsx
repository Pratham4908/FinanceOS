import React, { useState, useMemo } from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/constants/theme";
import { calculateSipStepUp } from "@/lib/sipStepUpCalculator";
import * as Haptics from "expo-haptics";

const STEP_UP_PRESETS = [5, 10, 15];
const BASE_SIP_PRESETS = [10000, 15000, 25000];

export function SipStepUpAcceleratorCard() {
  const { colors, isLight } = useTheme();
  const [initialSip, setInitialSip] = useState<number>(15000);
  const [stepUpPct, setStepUpPct] = useState<number>(10);

  const report = useMemo(
    () =>
      calculateSipStepUp({
        initialMonthlySipInr: initialSip,
        annualStepUpPct: stepUpPct,
        tenureYears: 20,
        expectedCagrPct: 12.5,
      }),
    [initialSip, stepUpPct]
  );

  const s = useMemo(
    () =>
      StyleSheet.create({
        container: {
          backgroundColor: isLight ? "#ffffff" : "#121b18",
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
        badge: {
          flexDirection: "row",
          alignItems: "center",
          gap: 4,
          paddingHorizontal: 8,
          paddingVertical: 4,
          borderRadius: 10,
          backgroundColor: isLight ? "#dcfce7" : "#064e3b",
        },
        badgeText: {
          fontSize: 11,
          fontWeight: "800",
          color: isLight ? "#166534" : "#4ade80",
        },
        heroBox: {
          backgroundColor: isLight ? "#f0fdf4" : "#03291e",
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
          color: isLight ? "#166534" : "#86efac",
          marginBottom: 2,
        },
        heroValue: {
          fontSize: 24,
          fontWeight: "800",
          color: isLight ? "#15803d" : "#4ade80",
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
          backgroundColor: isLight ? "#f8fafc" : "#1a2522",
          padding: 10,
          borderRadius: 12,
          borderWidth: 1,
          borderColor: isLight ? "#e2e8f0" : "#283b35",
        },
        compColGreen: {
          backgroundColor: isLight ? "#ecfdf5" : "#064e3b",
          borderColor: isLight ? "#86efac" : "#10b981",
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
          marginBottom: 10,
        },
        chip: {
          flex: 1,
          paddingVertical: 6,
          alignItems: "center",
          justifyContent: "center",
          borderRadius: 8,
          backgroundColor: isLight ? "#f1f5f9" : "#1e2c28",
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
        footerBanner: {
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
          backgroundColor: isLight ? "#eff6ff" : "#172554",
          padding: 10,
          borderRadius: 10,
        },
        footerText: {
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
            <Ionicons name="rocket" size={18} color={isLight ? "#059669" : "#34d399"} />
          </View>
          <View>
            <Text style={s.cardTitle}>SIP Step-Up Accelerator</Text>
            <Text style={s.subHeader}>Annual 10% Wealth Compounding</Text>
          </View>
        </View>
        <View style={s.badge}>
          <Ionicons name="trending-up" size={12} color={isLight ? "#166534" : "#4ade80"} />
          <Text style={s.badgeText}>{report.wealthBoostMultiplier}x Wealth Multiplier</Text>
        </View>
      </View>

      {/* Hero Extra Wealth Generated */}
      <View style={s.heroBox}>
        <Text style={s.heroLabel}>20-YEAR STEP-UP CORPUS ({stepUpPct}% ANNUAL TOP-UP)</Text>
        <Text style={s.heroValue}>₹{(report.stepUpSip.finalCorpusInr / 10000000).toFixed(2)} Crores</Text>
        <Text style={s.heroSub}>
          +₹{(report.extraWealthGeneratedInr / 10000000).toFixed(2)} Cr extra wealth vs static SIP (Ending SIP: ₹{report.stepUpSip.endingMonthlySipInr.toLocaleString("en-IN")}/mo)
        </Text>
      </View>

      {/* Comparison Grid */}
      <View style={s.compRow}>
        <View style={s.compCol}>
          <Text style={s.compTitle}>STATIC ₹{(initialSip / 1000).toFixed(0)}k SIP</Text>
          <Text style={s.compVal}>₹{(report.staticSip.finalCorpusInr / 10000000).toFixed(2)} Cr</Text>
          <Text style={s.compSub}>Invested: ₹{(report.staticSip.totalInvestedInr / 100000).toFixed(0)}L</Text>
        </View>
        <View style={[s.compCol, s.compColGreen]}>
          <Text style={[s.compTitle, { color: isLight ? "#166534" : "#86efac" }]}>
            {stepUpPct}% STEP-UP SIP
          </Text>
          <Text style={[s.compVal, { color: isLight ? "#047857" : "#34d399" }]}>
            ₹{(report.stepUpSip.finalCorpusInr / 10000000).toFixed(2)} Cr
          </Text>
          <Text style={[s.compSub, { color: isLight ? "#166534" : "#86efac" }]}>
            Gain: ₹{(report.stepUpSip.wealthGainInr / 10000000).toFixed(2)} Cr
          </Text>
        </View>
      </View>

      {/* Step-Up Rate Chips */}
      <View style={s.chipsRow}>
        {STEP_UP_PRESETS.map((pct) => {
          const isActive = stepUpPct === pct;
          return (
            <Pressable
              key={pct}
              style={[s.chip, isActive && s.chipActive]}
              onPress={() => {
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setStepUpPct(pct);
              }}
            >
              <Text style={[s.chipText, isActive && s.chipTextActive]}>+{pct}% / Year</Text>
            </Pressable>
          );
        })}
      </View>

      {/* Base SIP Chips */}
      <View style={s.chipsRow}>
        {BASE_SIP_PRESETS.map((amt) => {
          const isActive = initialSip === amt;
          return (
            <Pressable
              key={amt}
              style={[s.chip, isActive && s.chipActive]}
              onPress={() => {
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setInitialSip(amt);
              }}
            >
              <Text style={[s.chipText, isActive && s.chipTextActive]}>
                ₹{(amt / 1000).toFixed(0)}k Base
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={s.footerBanner}>
        <Ionicons name="sparkles" size={16} color={isLight ? "#1e40af" : "#93c5fd"} />
        <Text style={s.footerText}>
          Stepping up your SIP as your salary increases prevents lifestyle inflation and accelerates retirement by 5+ years.
        </Text>
      </View>
    </View>
  );
}

