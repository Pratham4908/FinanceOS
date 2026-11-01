import React, { useState, useMemo } from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/constants/theme";
import { calculateIpoListingGains } from "@/lib/ipoGmpCalculator";
import * as Haptics from "expo-haptics";

const IPO_PRESETS = [
  { name: "Apex FinTech", issuePrice: 450, lotSize: 33, gmp: 195, sub: 24 },
  { name: "Solaris Green Power", issuePrice: 120, lotSize: 125, gmp: 68, sub: 45 },
  { name: "BioGen Pharma", issuePrice: 780, lotSize: 19, gmp: 140, sub: 12 },
];

export function IpoGmpRadarCard() {
  const { colors, isLight } = useTheme();
  const [selectedIpo, setSelectedIpo] = useState(IPO_PRESETS[0]);

  const report = useMemo(
    () =>
      calculateIpoListingGains({
        companyName: selectedIpo.name,
        issuePriceInr: selectedIpo.issuePrice,
        lotSize: selectedIpo.lotSize,
        greyMarketPremiumGmpInr: selectedIpo.gmp,
        retailSubscriptionTimes: selectedIpo.sub,
      }),
    [selectedIpo]
  );

  const s = useMemo(
    () =>
      StyleSheet.create({
        container: {
          backgroundColor: isLight ? "#ffffff" : "#131b1e",
          borderRadius: 20,
          padding: 18,
          marginBottom: 16,
          borderWidth: 1,
          borderColor: isLight ? "#a7f3d0" : "#047857",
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
          color: isLight ? "#166534" : "#86efac",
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
        statsRow: {
          flexDirection: "row",
          gap: 8,
          marginBottom: 12,
        },
        statBox: {
          flex: 1,
          backgroundColor: isLight ? "#f8fafc" : "#1b2528",
          padding: 10,
          borderRadius: 12,
          borderWidth: 1,
          borderColor: isLight ? "#e2e8f0" : "#28393e",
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
          backgroundColor: isLight ? "#f1f5f9" : "#1c2b2f",
        },
        chipActive: {
          backgroundColor: isLight ? "#dcfce7" : "#065f46",
        },
        chipText: {
          fontSize: 10,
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
            <Ionicons name="trending-up" size={18} color={isLight ? "#10b981" : "#34d399"} />
          </View>
          <View>
            <Text style={s.cardTitle}>IPO Grey Market Radar</Text>
            <Text style={s.subHeader}>Live GMP & Allotment Odds</Text>
          </View>
        </View>
        <View style={s.badge}>
          <Ionicons name="sparkles" size={12} color={isLight ? "#166534" : "#4ade80"} />
          <Text style={s.badgeText}>+{report.expectedListingGainPct}% GMP</Text>
        </View>
      </View>

      {/* Hero Expected Profit */}
      <View style={s.heroBox}>
        <Text style={s.heroLabel}>PROJECTED LISTING PROFIT PER LOT</Text>
        <Text style={s.heroValue}>+₹{report.expectedProfitPerLotInr.toLocaleString("en-IN")}</Text>
        <Text style={s.heroSub}>
          Listing at ₹{report.expectedListingPriceInr} vs Issue ₹{report.issuePriceInr} • Lot Cost: ₹{report.lotInvestmentInr.toLocaleString("en-IN")}
        </Text>
      </View>

      {/* Stats Grid */}
      <View style={s.statsRow}>
        <View style={s.statBox}>
          <Text style={s.statBoxLabel}>Grey Market (GMP)</Text>
          <Text style={[s.statBoxVal, { color: isLight ? "#059669" : "#34d399" }]}>
            +₹{report.greyMarketPremiumGmpInr}
          </Text>
        </View>
        <View style={s.statBox}>
          <Text style={s.statBoxLabel}>Allotment Odds</Text>
          <Text style={s.statBoxVal}>{report.allotmentProbabilityPct}% ({selectedIpo.sub}x)</Text>
        </View>
        <View style={s.statBox}>
          <Text style={s.statBoxLabel}>Verdict</Text>
          <Text style={[s.statBoxVal, { color: isLight ? "#059669" : "#34d399", fontSize: 11 }]}>
            {report.verdict.split(" ")[0]}
          </Text>
        </View>
      </View>

      {/* IPO Presets */}
      <View style={s.chipsRow}>
        {IPO_PRESETS.map((ipo) => {
          const isActive = selectedIpo.name === ipo.name;
          return (
            <Pressable
              key={ipo.name}
              style={[s.chip, isActive && s.chipActive]}
              onPress={() => {
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setSelectedIpo(ipo);
              }}
            >
              <Text style={[s.chipText, isActive && s.chipTextActive]}>
                {ipo.name.split(" ")[0]} (+{((ipo.gmp / ipo.issuePrice) * 100).toFixed(0)}%)
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={s.footerBanner}>
        <Ionicons name="information-circle" size={16} color={isLight ? "#1e40af" : "#93c5fd"} />
        <Text style={s.footerText}>
          Grey Market Premium (GMP) reflects unlisted market sentiment and predicts opening listing price.
        </Text>
      </View>
    </View>
  );
}

