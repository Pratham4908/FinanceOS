import React, { useState, useMemo } from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/constants/theme";
import { calculateSuperTopUpOptimization } from "@/lib/healthInsuranceTopUp";
import * as Haptics from "expo-haptics";

const COVER_OPTIONS = [
  { label: "₹25 Lakhs", value: 2500000 },
  { label: "₹50 Lakhs", value: 5000000 },
  { label: "₹1 Crore", value: 10000000 },
];

export function HealthInsuranceTopUpCard() {
  const { colors, isLight } = useTheme();
  const [targetCover, setTargetCover] = useState<number>(10000000);
  const [includeParents, setIncludeParents] = useState<boolean>(true);

  const report = useMemo(() => {
    return calculateSuperTopUpOptimization({
      baseCoverInr: 500000,
      targetTotalCoverInr: targetCover,
      deductibleInr: 500000,
      isSelfSeniorCitizen: false,
      areParentsCovered: includeParents,
      areParentsSeniorCitizens: true,
      preventiveCheckupClaimed: true,
    });
  }, [targetCover, includeParents]);

  const s = useMemo(
    () =>
      StyleSheet.create({
        container: {
          backgroundColor: isLight ? "#ffffff" : "#0d1b22",
          borderRadius: 20,
          padding: 18,
          marginBottom: 16,
          borderWidth: 1,
          borderColor: isLight ? "#cffafe" : "#0891b2",
          shadowColor: "#06b6d4",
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
          backgroundColor: isLight ? "#ecfeff" : "#164e63",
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
          backgroundColor: isLight ? "#ccfbf1" : "#115e59",
        },
        savingsText: {
          fontSize: 11,
          fontWeight: "800",
          color: isLight ? "#0f766e" : "#5eead4",
        },
        heroBox: {
          backgroundColor: isLight ? "#f0fdfa" : "#042f2e",
          borderRadius: 14,
          padding: 14,
          alignItems: "center",
          marginBottom: 12,
          borderWidth: 1,
          borderColor: isLight ? "#99f6e4" : "#134e4a",
        },
        heroLabel: {
          fontSize: 11,
          fontWeight: "700",
          color: isLight ? "#0f766e" : "#5eead4",
          marginBottom: 2,
        },
        heroValue: {
          fontSize: 24,
          fontWeight: "800",
          color: isLight ? "#115e59" : "#2dd4bf",
        },
        heroSub: {
          fontSize: 11,
          color: colors.secondary,
          marginTop: 2,
        },
        breakdownRow: {
          flexDirection: "row",
          gap: 8,
          marginBottom: 12,
        },
        colBox: {
          flex: 1,
          backgroundColor: isLight ? "#f8fafc" : "#16202a",
          padding: 10,
          borderRadius: 12,
          borderWidth: 1,
          borderColor: isLight ? "#e2e8f0" : "#1e293b",
        },
        colBoxHighlight: {
          backgroundColor: isLight ? "#ecfdf5" : "#064e3b",
          borderColor: isLight ? "#10b981" : "#34d399",
        },
        colTitle: {
          fontSize: 10,
          fontWeight: "700",
          color: colors.secondary,
          marginBottom: 4,
        },
        colPrice: {
          fontSize: 15,
          fontWeight: "800",
          color: colors.text,
          marginBottom: 2,
        },
        colDetail: {
          fontSize: 9,
          color: colors.secondary,
          lineHeight: 13,
        },
        selectorLabel: {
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
          backgroundColor: isLight ? "#f1f5f9" : "#1e293b",
        },
        chipActive: {
          backgroundColor: isLight ? "#cffafe" : "#0e7490",
        },
        chipText: {
          fontSize: 11,
          fontWeight: "600",
          color: colors.secondary,
        },
        chipTextActive: {
          color: isLight ? "#0e7490" : "#ffffff",
          fontWeight: "800",
        },
        taxFooter: {
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          backgroundColor: isLight ? "#f0f9ff" : "#0c283d",
          padding: 10,
          borderRadius: 10,
        },
        taxLeft: {
          flexDirection: "row",
          alignItems: "center",
          gap: 6,
        },
        taxText: {
          fontSize: 11,
          color: isLight ? "#0369a1" : "#7dd3fc",
          fontWeight: "600",
        },
        toggleBtn: {
          paddingHorizontal: 8,
          paddingVertical: 3,
          borderRadius: 6,
          backgroundColor: isLight ? "#e0f2fe" : "#0369a1",
        },
        toggleBtnText: {
          fontSize: 10,
          fontWeight: "700",
          color: isLight ? "#0369a1" : "#e0f2fe",
        },
      }),
    [colors, isLight]
  );

  return (
    <View style={s.container}>
      <View style={s.headerRow}>
        <View style={s.titleContainer}>
          <View style={s.iconBubble}>
            <Ionicons name="medical" size={18} color={isLight ? "#0891b2" : "#22d3ee"} />
          </View>
          <View>
            <Text style={s.cardTitle}>Super Top-Up Arbitrage</Text>
            <Text style={s.subHeader}>₹1 Crore Health Shield Optimizer</Text>
          </View>
        </View>
        <View style={s.savingsBadge}>
          <Ionicons name="trending-down" size={12} color={isLight ? "#0f766e" : "#5eead4"} />
          <Text style={s.savingsText}>{report.savingsPercentage}% Cheaper</Text>
        </View>
      </View>

      {/* Target Cover Selector */}
      <Text style={s.selectorLabel}>Desired Umbrella Health Cover</Text>
      <View style={s.chipRow}>
        {COVER_OPTIONS.map((opt) => {
          const isActive = targetCover === opt.value;
          return (
            <Pressable
              key={opt.value}
              style={[s.chip, isActive && s.chipActive]}
              onPress={() => {
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setTargetCover(opt.value);
              }}
            >
              <Text style={[s.chipText, isActive && s.chipTextActive]}>{opt.label}</Text>
            </Pressable>
          );
        })}
      </View>

      {/* Hero 10-Year Cumulative Savings */}
      <View style={s.heroBox}>
        <Text style={s.heroLabel}>10-YEAR COMPOUNDED ARBITRAGE SAVINGS</Text>
        <Text style={s.heroValue}>₹{report.tenYearCumulativeSavingsCompounded.toLocaleString("en-IN")}</Text>
        <Text style={s.heroSub}>
          Save ₹{report.annualSavingsInr.toLocaleString("en-IN")}/yr vs standalone high base insurance
        </Text>
      </View>

      {/* Comparison: Base Only vs Base + Super Top-Up */}
      <View style={s.breakdownRow}>
        <View style={s.colBox}>
          <Text style={s.colTitle}>STANDALONE BASE</Text>
          <Text style={s.colPrice}>₹{report.baseOnlyOption.annualPremiumInr.toLocaleString("en-IN")}/yr</Text>
          <Text style={s.colDetail}>High 1st-rupee risk loaded premium</Text>
        </View>
        <View style={[s.colBox, s.colBoxHighlight]}>
          <Text style={[s.colTitle, { color: isLight ? "#166534" : "#86efac" }]}>₹5L BASE + SUPER TOP-UP</Text>
          <Text style={[s.colPrice, { color: isLight ? "#047857" : "#34d399" }]}>
            ₹{report.optimizedSuperTopUpOption.totalAnnualPremiumInr.toLocaleString("en-IN")}/yr
          </Text>
          <Text style={[s.colDetail, { color: isLight ? "#166534" : "#86efac" }]}>
            Base: ₹{report.optimizedSuperTopUpOption.basePremiumInr.toLocaleString("en-IN")} + Top-Up: ₹{report.optimizedSuperTopUpOption.topUpPremiumInr.toLocaleString("en-IN")}
          </Text>
        </View>
      </View>

      {/* Section 80D Tax Relief Footer */}
      <View style={s.taxFooter}>
        <View style={s.taxLeft}>
          <Ionicons name="receipt-outline" size={16} color={isLight ? "#0369a1" : "#7dd3fc"} />
          <Text style={s.taxText}>
            Sec 80D Limit: ₹{(report.section80D.total80dLimit / 1000).toFixed(0)}k (Tax Shield: ₹{report.section80D.taxShieldAmount30Pct.toLocaleString("en-IN")})
          </Text>
        </View>
        <Pressable
          style={s.toggleBtn}
          onPress={() => {
            void Haptics.selectionAsync();
            setIncludeParents(!includeParents);
          }}
        >
          <Text style={s.toggleBtnText}>
            {includeParents ? "Parents: ON (+₹50k)" : "Parents: OFF"}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
