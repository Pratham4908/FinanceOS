import React, { useState, useMemo } from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/constants/theme";
import { analyzeNoCostEmi } from "@/lib/noCostEmiAnalyzer";
import * as Haptics from "expo-haptics";

const ITEM_PRESETS = [40000, 80000, 140000];
const TENURE_OPTIONS: (3 | 6 | 9 | 12)[] = [3, 6, 9, 12];

export function NoCostEmiCard() {
  const { colors, isLight } = useTheme();
  const [price, setPrice] = useState<number>(80000);
  const [tenure, setTenure] = useState<3 | 6 | 9 | 12>(6);
  const [instantDiscount, setInstantDiscount] = useState<number>(3000);

  const report = useMemo(
    () =>
      analyzeNoCostEmi({
        itemOriginalPriceInr: price,
        tenureMonths: tenure,
        bankInterestRatePct: 15.0,
        bankProcessingFeeInr: 199,
        foregoneUpfrontInstantDiscountInr: instantDiscount,
      }),
    [price, tenure, instantDiscount]
  );

  const s = useMemo(
    () =>
      StyleSheet.create({
        container: {
          backgroundColor: isLight ? "#ffffff" : "#1a1618",
          borderRadius: 20,
          padding: 18,
          marginBottom: 16,
          borderWidth: 1,
          borderColor: isLight ? "#fecdd3" : "#9f1239",
          shadowColor: "#e11d48",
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
          backgroundColor: isLight ? "#ffe4e6" : "#881337",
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
          backgroundColor: isLight ? "#ffe4e6" : "#881337",
        },
        badgeText: {
          fontSize: 11,
          fontWeight: "800",
          color: isLight ? "#be123c" : "#fda4af",
        },
        heroBox: {
          backgroundColor: isLight ? "#fff1f2" : "#3b0718",
          borderRadius: 14,
          padding: 14,
          alignItems: "center",
          marginBottom: 12,
          borderWidth: 1,
          borderColor: isLight ? "#fecdd3" : "#881337",
        },
        heroLabel: {
          fontSize: 11,
          fontWeight: "700",
          color: isLight ? "#be123c" : "#fda4af",
          marginBottom: 2,
        },
        heroValue: {
          fontSize: 22,
          fontWeight: "800",
          color: isLight ? "#9f1239" : "#fecdd3",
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
          backgroundColor: isLight ? "#f8fafc" : "#221c1f",
          padding: 10,
          borderRadius: 12,
          borderWidth: 1,
          borderColor: isLight ? "#e2e8f0" : "#382930",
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
          backgroundColor: isLight ? "#f1f5f9" : "#282025",
        },
        chipActive: {
          backgroundColor: isLight ? "#ffe4e6" : "#9f1239",
        },
        chipText: {
          fontSize: 11,
          fontWeight: "600",
          color: colors.secondary,
        },
        chipTextActive: {
          color: isLight ? "#be123c" : "#ffffff",
          fontWeight: "800",
        },
        footerBanner: {
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
          backgroundColor: isLight ? "#fef2f2" : "#450a0a",
          padding: 10,
          borderRadius: 10,
        },
        footerText: {
          flex: 1,
          fontSize: 11,
          color: isLight ? "#991b1b" : "#fca5a5",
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
            <Ionicons name="alert-circle" size={18} color={isLight ? "#e11d48" : "#fb7185"} />
          </View>
          <View>
            <Text style={s.cardTitle}>No-Cost EMI Trap Radar</Text>
            <Text style={s.subHeader}>18% GST & Foregone Upfront Discount</Text>
          </View>
        </View>
        <View style={s.badge}>
          <Ionicons name="card" size={12} color={isLight ? "#be123c" : "#fda4af"} />
          <Text style={s.badgeText}>{report.netFinancialVerdict.recommendation}</Text>
        </View>
      </View>

      {/* Hero Recommendation */}
      <View style={s.heroBox}>
        <Text style={s.heroLabel}>HIDDEN OVERHEAD IN 'NO-COST' EMI</Text>
        <Text style={s.heroValue}>-₹{report.totalHiddenOverheadInr.toLocaleString("en-IN")}</Text>
        <Text style={s.heroSub}>
          GST on Interest: ₹{report.hiddenBankGstOnInterestInr} • Processing: ₹{report.bankProcessingFeeWithGstInr} • Lost Discount: ₹{report.foregoneUpfrontDiscountInr}
        </Text>
      </View>

      {/* Breakdown Grid */}
      <View style={s.compRow}>
        <View style={s.compCol}>
          <Text style={s.compTitle}>NOMINAL EMI</Text>
          <Text style={s.compVal}>₹{report.nominalMonthlyEmiInr.toLocaleString("en-IN")} / mo</Text>
          <Text style={s.compSub}>{tenure} months</Text>
        </View>
        <View style={s.compCol}>
          <Text style={s.compTitle}>NET ARBITRAGE</Text>
          <Text style={[s.compVal, { color: isLight ? "#e11d48" : "#fb7185" }]}>
            -₹{report.netFinancialVerdict.netFinancialDifferenceInr.toLocaleString("en-IN")}
          </Text>
          <Text style={s.compSub}>vs paying upfront</Text>
        </View>
      </View>

      {/* Tenure Chips */}
      <View style={s.chipsRow}>
        {TENURE_OPTIONS.map((m) => {
          const isActive = tenure === m;
          return (
            <Pressable
              key={m}
              style={[s.chip, isActive && s.chipActive]}
              onPress={() => {
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setTenure(m);
              }}
            >
              <Text style={[s.chipText, isActive && s.chipTextActive]}>{m} Months</Text>
            </Pressable>
          );
        })}
      </View>

      {/* Price Presets */}
      <View style={s.chipsRow}>
        {ITEM_PRESETS.map((amt) => {
          const isActive = price === amt;
          return (
            <Pressable
              key={amt}
              style={[s.chip, isActive && s.chipActive]}
              onPress={() => {
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setPrice(amt);
              }}
            >
              <Text style={[s.chipText, isActive && s.chipTextActive]}>
                ₹{(amt / 1000).toFixed(0)}k Item
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={s.footerBanner}>
        <Ionicons name="information-circle" size={16} color={isLight ? "#991b1b" : "#fca5a5"} />
        <Text style={s.footerText}>{report.netFinancialVerdict.explanation}</Text>
      </View>
    </View>
  );
}

