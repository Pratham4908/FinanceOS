import React, { useState, useMemo } from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/constants/theme";
import {
  calculatePpfProjection,
  CURRENT_PPF_RATE_PCT,
  MAX_PPF_ANNUAL_DEPOSIT,
} from "@/lib/ppfCalculator";
import * as Haptics from "expo-haptics";

const DEPOSIT_PRESETS = [50000, 100000, 150000];
const TENURE_OPTIONS = [15, 20, 25];

export function PpfCalculatorCard() {
  const { colors, isLight } = useTheme();
  const [annualDeposit, setAnnualDeposit] = useState<number>(150000);
  const [tenureYears, setTenureYears] = useState<number>(15);
  const [isAprilLumpSum, setIsAprilLumpSum] = useState<boolean>(true);

  const report = useMemo(() => {
    return calculatePpfProjection({
      annualDeposit,
      tenureYears,
      depositFrequency: isAprilLumpSum ? "annual_lump_sum_april" : "monthly",
    });
  }, [annualDeposit, tenureYears, isAprilLumpSum]);

  const s = useMemo(
    () =>
      StyleSheet.create({
        container: {
          backgroundColor: isLight ? "#ffffff" : "#0d1b17",
          borderRadius: 20,
          padding: 18,
          marginBottom: 16,
          borderWidth: 1,
          borderColor: isLight ? "#d1fae5" : "#065f46",
          shadowColor: "#059669",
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
        rateBadge: {
          flexDirection: "row",
          alignItems: "center",
          gap: 4,
          paddingHorizontal: 8,
          paddingVertical: 4,
          borderRadius: 10,
          backgroundColor: isLight ? "#dcfce7" : "#064e3b",
        },
        rateText: {
          fontSize: 11,
          fontWeight: "700",
          color: isLight ? "#166534" : "#4ade80",
        },
        eeeTag: {
          paddingHorizontal: 6,
          paddingVertical: 2,
          borderRadius: 6,
          backgroundColor: isLight ? "#fef3c7" : "#78350f",
          alignSelf: "flex-start",
          marginBottom: 14,
        },
        eeeText: {
          fontSize: 10,
          fontWeight: "800",
          color: isLight ? "#92400e" : "#fef08a",
          letterSpacing: 0.5,
        },
        heroBanner: {
          backgroundColor: isLight ? "#f0fdf4" : "#022c22",
          borderRadius: 14,
          padding: 14,
          alignItems: "center",
          marginBottom: 14,
          borderWidth: 1,
          borderColor: isLight ? "#bbf7d0" : "#064e3b",
        },
        heroLabel: {
          fontSize: 12,
          fontWeight: "600",
          color: isLight ? "#166534" : "#86efac",
          marginBottom: 4,
        },
        heroAmount: {
          fontSize: 26,
          fontWeight: "800",
          color: isLight ? "#047857" : "#34d399",
        },
        heroSub: {
          fontSize: 11,
          color: colors.secondary,
          marginTop: 4,
        },
        statsRow: {
          flexDirection: "row",
          gap: 8,
          marginBottom: 14,
        },
        statBox: {
          flex: 1,
          backgroundColor: isLight ? "#f8fafc" : "#13231e",
          padding: 10,
          borderRadius: 12,
          borderWidth: 1,
          borderColor: isLight ? "#e2e8f0" : "#1e3a31",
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
        filterLabel: {
          fontSize: 12,
          fontWeight: "700",
          color: colors.secondary,
          marginBottom: 6,
          marginTop: 2,
        },
        chipRow: {
          flexDirection: "row",
          gap: 8,
          marginBottom: 12,
        },
        chip: {
          flex: 1,
          paddingVertical: 7,
          alignItems: "center",
          justifyContent: "center",
          borderRadius: 10,
          backgroundColor: isLight ? "#f1f5f9" : "#162b24",
          borderWidth: 1,
          borderColor: "transparent",
        },
        chipActive: {
          backgroundColor: isLight ? "#ecfdf5" : "#065f46",
          borderColor: isLight ? "#10b981" : "#34d399",
        },
        chipText: {
          fontSize: 11,
          fontWeight: "600",
          color: colors.secondary,
        },
        chipTextActive: {
          color: isLight ? "#065f46" : "#ffffff",
          fontWeight: "800",
        },
        bonusBanner: {
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
          backgroundColor: isLight ? "#eff6ff" : "#172554",
          padding: 10,
          borderRadius: 10,
          marginTop: 4,
        },
        bonusText: {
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
            <Ionicons name="shield-checkmark" size={18} color={isLight ? "#059669" : "#34d399"} />
          </View>
          <View>
            <Text style={s.cardTitle}>PPF Sovereign Vault</Text>
            <Text style={s.subHeader}>Public Provident Fund Compounding</Text>
          </View>
        </View>
        <View style={s.rateBadge}>
          <Ionicons name="trending-up" size={12} color={isLight ? "#166534" : "#4ade80"} />
          <Text style={s.rateText}>{CURRENT_PPF_RATE_PCT}% p.a.</Text>
        </View>
      </View>

      <View style={s.eeeTag}>
        <Text style={s.eeeText}>🛡️ EEE STATUS: 100% TAX-FREE UNDER SEC 10(11)</Text>
      </View>

      {/* Hero Maturity Display */}
      <View style={s.heroBanner}>
        <Text style={s.heroLabel}>TAX-FREE MATURITY CORPUS ({tenureYears} YEARS)</Text>
        <Text style={s.heroAmount}>₹{report.maturityCorpus.toLocaleString("en-IN")}</Text>
        <Text style={s.heroSub}>
          Principal: ₹{report.totalPrincipalInvested.toLocaleString("en-IN")} • Tax-Free Interest: ₹{report.totalTaxFreeInterest.toLocaleString("en-IN")} ({report.wealthMultiplierRatio}x)
        </Text>
      </View>

      {/* Triple Stat Box */}
      <View style={s.statsRow}>
        <View style={s.statBox}>
          <Text style={s.statBoxLabel}>Sec 80C Shield</Text>
          <Text style={s.statBoxVal}>₹{(report.annual80cTaxShield / 1000).toFixed(1)}k/yr</Text>
        </View>
        <View style={s.statBox}>
          <Text style={s.statBoxLabel}>Total Tax Saved</Text>
          <Text style={s.statBoxVal}>₹{(report.totalTaxSavedOverTenure / 100000).toFixed(2)}L</Text>
        </View>
        <View style={s.statBox}>
          <Text style={s.statBoxLabel}>Partial Liquidity</Text>
          <Text style={s.statBoxVal}>From Yr 7</Text>
        </View>
      </View>

      {/* Annual Deposit Presets */}
      <Text style={s.filterLabel}>Annual Deposit</Text>
      <View style={s.chipRow}>
        {DEPOSIT_PRESETS.map((preset) => {
          const isActive = annualDeposit === preset;
          return (
            <Pressable
              key={preset}
              style={[s.chip, isActive && s.chipActive]}
              onPress={() => {
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setAnnualDeposit(preset);
              }}
            >
              <Text style={[s.chipText, isActive && s.chipTextActive]}>
                ₹{(preset / 1000).toFixed(0)}k{preset === MAX_PPF_ANNUAL_DEPOSIT ? " (Max)" : ""}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Tenure Extensions */}
      <Text style={s.filterLabel}>Tenure / Block Extensions</Text>
      <View style={s.chipRow}>
        {TENURE_OPTIONS.map((tenure) => {
          const isActive = tenureYears === tenure;
          return (
            <Pressable
              key={tenure}
              style={[s.chip, isActive && s.chipActive]}
              onPress={() => {
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setTenureYears(tenure);
              }}
            >
              <Text style={[s.chipText, isActive && s.chipTextActive]}>
                {tenure} Yrs {tenure === 15 ? "(Standard)" : `(+${(tenure - 15) / 5} Block)`}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* April 5th Strategy Note */}
      <Pressable
        style={s.bonusBanner}
        onPress={() => {
          void Haptics.selectionAsync();
          setIsAprilLumpSum(!isAprilLumpSum);
        }}
      >
        <Ionicons name="bulb-outline" size={16} color={isLight ? "#1e40af" : "#93c5fd"} />
        <Text style={s.bonusText}>
          {isAprilLumpSum
            ? `💡 Depositing between April 1–5 yields full 12 months compounding. (Active: April Lump Sum)`
            : `Monthly installments active. Switching to April 1-5 yields extra ₹${report.aprilTimingBonusVsLateDeposit.toLocaleString("en-IN")}.`}
        </Text>
      </Pressable>
    </View>
  );
}
