import React, { useState, useMemo } from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/constants/theme";
import { compareReitVsPhysicalProperty, POPULAR_INDIAN_REITS } from "@/lib/reitSimulator";
import { calculateRentalYield } from "@/lib/rentalYieldCalculator";
import * as Haptics from "expo-haptics";

const CAPITAL_PRESETS = [1000000, 2500000, 5000000];

export function RealEstateReitCard() {
  const { colors, isLight } = useTheme();
  const [capital, setCapital] = useState<number>(2500000);
  const [activeTab, setActiveTab] = useState<"reit" | "rental">("reit");

  const reitReport = useMemo(() => compareReitVsPhysicalProperty(capital, 5), [capital]);
  const rentalReport = useMemo(
    () =>
      calculateRentalYield({
        propertyPurchasePriceInr: capital,
        monthlyRentInr: Math.round((capital * 0.03) / 12),
        propertyType: "residential",
      }),
    [capital]
  );

  const s = useMemo(
    () =>
      StyleSheet.create({
        container: {
          backgroundColor: isLight ? "#ffffff" : "#131b24",
          borderRadius: 20,
          padding: 18,
          marginBottom: 16,
          borderWidth: 1,
          borderColor: isLight ? "#bae6fd" : "#0284c7",
          shadowColor: "#0284c7",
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
          backgroundColor: isLight ? "#e0f2fe" : "#0c4a6e",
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
          backgroundColor: isLight ? "#e0f2fe" : "#075985",
        },
        badgeText: {
          fontSize: 11,
          fontWeight: "800",
          color: isLight ? "#0369a1" : "#7dd3fc",
        },
        tabRow: {
          flexDirection: "row",
          gap: 6,
          marginBottom: 12,
        },
        tabBtn: {
          flex: 1,
          paddingVertical: 6,
          alignItems: "center",
          justifyContent: "center",
          borderRadius: 8,
          backgroundColor: isLight ? "#f1f5f9" : "#1e293b",
        },
        tabBtnActive: {
          backgroundColor: isLight ? "#e0f2fe" : "#0284c7",
        },
        tabText: {
          fontSize: 11,
          fontWeight: "600",
          color: colors.secondary,
        },
        tabTextActive: {
          color: isLight ? "#0284c7" : "#ffffff",
          fontWeight: "800",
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
          color: isLight ? "#0369a1" : "#7dd3fc",
          marginBottom: 2,
        },
        heroValue: {
          fontSize: 24,
          fontWeight: "800",
          color: isLight ? "#0284c7" : "#38bdf8",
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
          backgroundColor: isLight ? "#f8fafc" : "#1b2533",
          padding: 10,
          borderRadius: 12,
          borderWidth: 1,
          borderColor: isLight ? "#e2e8f0" : "#283548",
        },
        compColGreen: {
          backgroundColor: isLight ? "#f0fdf4" : "#064e3b",
          borderColor: isLight ? "#86efac" : "#059669",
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
          marginBottom: 12,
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
          backgroundColor: isLight ? "#e0f2fe" : "#0284c7",
        },
        chipText: {
          fontSize: 11,
          fontWeight: "600",
          color: colors.secondary,
        },
        chipTextActive: {
          color: isLight ? "#0284c7" : "#ffffff",
          fontWeight: "800",
        },
        footerBanner: {
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
          backgroundColor: isLight ? "#f8fafc" : "#16202a",
          padding: 10,
          borderRadius: 10,
        },
        footerText: {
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
            <Ionicons name="business" size={18} color={isLight ? "#0284c7" : "#38bdf8"} />
          </View>
          <View>
            <Text style={s.cardTitle}>Real Estate & REIT Compass</Text>
            <Text style={s.subHeader}>Fractional Commercial vs Physical Flats</Text>
          </View>
        </View>
        <View style={s.badge}>
          <Ionicons name="trending-up" size={12} color={isLight ? "#0369a1" : "#7dd3fc"} />
          <Text style={s.badgeText}>7.3% REIT Yield</Text>
        </View>
      </View>

      {/* Tabs */}
      <View style={s.tabRow}>
        <Pressable
          style={[s.tabBtn, activeTab === "reit" && s.tabBtnActive]}
          onPress={() => {
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            setActiveTab("reit");
          }}
        >
          <Text style={[s.tabText, activeTab === "reit" && s.tabTextActive]}>REITs vs Physical</Text>
        </Pressable>
        <Pressable
          style={[s.tabBtn, activeTab === "rental" && s.tabBtnActive]}
          onPress={() => {
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            setActiveTab("rental");
          }}
        >
          <Text style={[s.tabText, activeTab === "rental" && s.tabTextActive]}>Rental Yield / Sec 24</Text>
        </Pressable>
      </View>

      {/* Hero Display */}
      {activeTab === "reit" ? (
        <View style={s.heroBox}>
          <Text style={s.heroLabel}>5-YEAR REIT CASH FLOW ADVANTAGE</Text>
          <Text style={s.heroValue}>+₹{reitReport.reitCashFlowAdvantageInr.toLocaleString("en-IN")}</Text>
          <Text style={s.heroSub}>
            REIT Cash: ₹{reitReport.reitPortfolio.totalCashReceivedOverTenureInr.toLocaleString("en-IN")} vs Physical Rent: ₹{reitReport.physicalProperty.totalRentReceivedOverTenureInr.toLocaleString("en-IN")}
          </Text>
        </View>
      ) : (
        <View style={s.heroBox}>
          <Text style={s.heroLabel}>NET OPERATING RENTAL YIELD</Text>
          <Text style={s.heroValue}>{rentalReport.netRentalYieldPct}% net</Text>
          <Text style={s.heroSub}>
            Gross: ₹{rentalReport.grossAnnualRentInr.toLocaleString("en-IN")}/yr • Sec 24(a) 30% Deduction: ₹{rentalReport.taxSection24aStandardDeductionInr.toLocaleString("en-IN")}
          </Text>
        </View>
      )}

      {/* Comparison Grid */}
      <View style={s.compRow}>
        <View style={s.compCol}>
          <Text style={s.compTitle}>PHYSICAL FLAT</Text>
          <Text style={s.compVal}>2.2% Net Yield</Text>
          <Text style={s.compSub}>3-12 mo liquidity • 6% stamp duty</Text>
        </View>
        <View style={[s.compCol, s.compColGreen]}>
          <Text style={[s.compTitle, { color: isLight ? "#15803d" : "#86efac" }]}>COMMERCIAL REIT</Text>
          <Text style={[s.compVal, { color: isLight ? "#166534" : "#4ade80" }]}>7.3% Cash Payout</Text>
          <Text style={[s.compSub, { color: isLight ? "#15803d" : "#86efac" }]}>Instant Demat • 0% stamp duty</Text>
        </View>
      </View>

      {/* Presets */}
      <View style={s.chipsRow}>
        {CAPITAL_PRESETS.map((amt) => {
          const isActive = capital === amt;
          return (
            <Pressable
              key={amt}
              style={[s.chip, isActive && s.chipActive]}
              onPress={() => {
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setCapital(amt);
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
        <Ionicons name="sparkles" size={16} color={isLight ? "#0284c7" : "#38bdf8"} />
        <Text style={s.footerText}>{reitReport.verdict}</Text>
      </View>
    </View>
  );
}

