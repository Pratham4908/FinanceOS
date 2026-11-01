import React, { useState, useMemo } from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/constants/theme";
import { calculateScss, CURRENT_SCSS_RATE_PCT, MAX_SCSS_DEPOSIT } from "@/lib/scssCalculator";
import * as Haptics from "expo-haptics";

const SCSS_PRESETS = [500000, 1500000, 3000000];

export function ScssCard() {
  const { colors, isLight } = useTheme();
  const [deposit, setDeposit] = useState<number>(3000000);

  const report = useMemo(() => {
    return calculateScss({ depositAmount: deposit });
  }, [deposit]);

  const s = useMemo(
    () =>
      StyleSheet.create({
        container: {
          backgroundColor: isLight ? "#ffffff" : "#171221",
          borderRadius: 20,
          padding: 18,
          marginBottom: 16,
          borderWidth: 1,
          borderColor: isLight ? "#ede9fe" : "#6d28d9",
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
        rateBadge: {
          flexDirection: "row",
          alignItems: "center",
          gap: 4,
          paddingHorizontal: 8,
          paddingVertical: 4,
          borderRadius: 10,
          backgroundColor: isLight ? "#ede9fe" : "#5b21b6",
        },
        rateText: {
          fontSize: 11,
          fontWeight: "800",
          color: isLight ? "#6d28d9" : "#c4b5fd",
        },
        heroBox: {
          backgroundColor: isLight ? "#faf5ff" : "#2e1065",
          borderRadius: 14,
          padding: 14,
          alignItems: "center",
          marginBottom: 12,
          borderWidth: 1,
          borderColor: isLight ? "#ddd6fe" : "#5b21b6",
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
        statsRow: {
          flexDirection: "row",
          gap: 8,
          marginBottom: 12,
        },
        statBox: {
          flex: 1,
          backgroundColor: isLight ? "#f8fafc" : "#1e1b2e",
          padding: 10,
          borderRadius: 12,
          borderWidth: 1,
          borderColor: isLight ? "#e2e8f0" : "#2e2942",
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
          backgroundColor: isLight ? "#f1f5f9" : "#241f38",
        },
        chipActive: {
          backgroundColor: isLight ? "#ede9fe" : "#5b21b6",
        },
        chipText: {
          fontSize: 11,
          fontWeight: "600",
          color: colors.secondary,
        },
        chipTextActive: {
          color: isLight ? "#6d28d9" : "#f5f3ff",
          fontWeight: "800",
        },
        calendarBanner: {
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
          backgroundColor: isLight ? "#fef3c7" : "#78350f",
          padding: 10,
          borderRadius: 10,
        },
        calendarText: {
          flex: 1,
          fontSize: 11,
          color: isLight ? "#92400e" : "#fef3c7",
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
            <Ionicons name="gift" size={18} color={isLight ? "#6d28d9" : "#a78bfa"} />
          </View>
          <View>
            <Text style={s.cardTitle}>SCSS Senior Income</Text>
            <Text style={s.subHeader}>Sovereign Quarterly Dividend Vault</Text>
          </View>
        </View>
        <View style={s.rateBadge}>
          <Ionicons name="star" size={12} color={isLight ? "#6d28d9" : "#c4b5fd"} />
          <Text style={s.rateText}>{CURRENT_SCSS_RATE_PCT}% p.a.</Text>
        </View>
      </View>

      {/* Hero Quarterly Payout */}
      <View style={s.heroBox}>
        <Text style={s.heroLabel}>QUARTERLY CASH DIVIDEND PAYOUT</Text>
        <Text style={s.heroValue}>₹{report.quarterlyPayoutInr.toLocaleString("en-IN")}</Text>
        <Text style={s.heroSub}>
          ₹{report.monthlyEquivalentCashFlowInr.toLocaleString("en-IN")}/mo • Total 5-Yr Interest: ₹{report.fiveYearTotalInterestPayoutInr.toLocaleString("en-IN")}
        </Text>
      </View>

      {/* Stats Row */}
      <View style={s.statsRow}>
        <View style={s.statBox}>
          <Text style={s.statBoxLabel}>Sec 80C Shield</Text>
          <Text style={s.statBoxVal}>₹{(report.section80cTaxDeduction / 1000).toFixed(0)}k</Text>
        </View>
        <View style={s.statBox}>
          <Text style={s.statBoxLabel}>Sec 80TTB Tax-Free</Text>
          <Text style={s.statBoxVal}>₹{(report.section80ttbInterestExemption / 1000).toFixed(0)}k/yr</Text>
        </View>
        <View style={s.statBox}>
          <Text style={s.statBoxLabel}>Maturity Total</Text>
          <Text style={s.statBoxVal}>₹{(report.maturityTotalInr / 100000).toFixed(1)}L</Text>
        </View>
      </View>

      {/* Deposit Presets */}
      <Text style={s.chipLabel}>Deposit Amount</Text>
      <View style={s.chipRow}>
        {SCSS_PRESETS.map((p) => {
          const isActive = deposit === p;
          return (
            <Pressable
              key={p}
              style={[s.chip, isActive && s.chipActive]}
              onPress={() => {
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setDeposit(p);
              }}
            >
              <Text style={[s.chipText, isActive && s.chipTextActive]}>
                ₹{(p / 100000).toFixed(0)}L{p === MAX_SCSS_DEPOSIT ? " (Max)" : ""}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Payout Calendar Banner */}
      <View style={s.calendarBanner}>
        <Ionicons name="calendar-outline" size={16} color={isLight ? "#92400e" : "#fef3c7"} />
        <Text style={s.calendarText}>
          🗓️ Credited directly on 1st April, 1st July, 1st Oct, 1st Jan. Sovereign backing by Govt of India.
        </Text>
      </View>
    </View>
  );
}
