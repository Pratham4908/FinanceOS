import React, { useState, useMemo } from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/constants/theme";
import { calculatePomis, CURRENT_POMIS_RATE_PCT } from "@/lib/pomisCalculator";
import { calculateNsc, CURRENT_NSC_RATE_PCT } from "@/lib/nscCalculator";
import { calculateKvp, CURRENT_KVP_RATE_PCT } from "@/lib/kvpCalculator";
import * as Haptics from "expo-haptics";

type PostalTab = "pomis" | "nsc" | "kvp";

export function PostalSavingsSuiteCard() {
  const { colors, isLight } = useTheme();
  const [activeTab, setActiveTab] = useState<PostalTab>("pomis");
  const [depositAmount, setDepositAmount] = useState<number>(500000);

  const pomis = useMemo(() => calculatePomis({ depositAmount, accountType: "joint" }), [depositAmount]);
  const nsc = useMemo(() => calculateNsc({ depositAmount }), [depositAmount]);
  const kvp = useMemo(() => calculateKvp({ depositAmount }), [depositAmount]);

  const s = useMemo(
    () =>
      StyleSheet.create({
        container: {
          backgroundColor: isLight ? "#ffffff" : "#171a21",
          borderRadius: 20,
          padding: 18,
          marginBottom: 16,
          borderWidth: 1,
          borderColor: isLight ? "#fed7aa" : "#9a3412",
          shadowColor: "#ea580c",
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
          backgroundColor: isLight ? "#ffedd5" : "#7c2d12",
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
          backgroundColor: isLight ? "#ffedd5" : "#7c2d12",
        },
        badgeText: {
          fontSize: 11,
          fontWeight: "800",
          color: isLight ? "#c2410c" : "#fdba74",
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
          backgroundColor: isLight ? "#ffedd5" : "#9a3412",
        },
        tabText: {
          fontSize: 11,
          fontWeight: "600",
          color: colors.secondary,
        },
        tabTextActive: {
          color: isLight ? "#c2410c" : "#fed7aa",
          fontWeight: "800",
        },
        heroBox: {
          backgroundColor: isLight ? "#fff7ed" : "#2d1609",
          borderRadius: 14,
          padding: 14,
          alignItems: "center",
          marginBottom: 12,
          borderWidth: 1,
          borderColor: isLight ? "#fed7aa" : "#9a3412",
        },
        heroLabel: {
          fontSize: 11,
          fontWeight: "700",
          color: isLight ? "#c2410c" : "#fdba74",
          marginBottom: 2,
        },
        heroValue: {
          fontSize: 24,
          fontWeight: "800",
          color: isLight ? "#9a3412" : "#fed7aa",
        },
        heroSub: {
          fontSize: 11,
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
          backgroundColor: isLight ? "#ffedd5" : "#7c2d12",
        },
        chipText: {
          fontSize: 11,
          fontWeight: "600",
          color: colors.secondary,
        },
        chipTextActive: {
          color: isLight ? "#c2410c" : "#fdba74",
          fontWeight: "800",
        },
        detailFooter: {
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
          backgroundColor: isLight ? "#f8fafc" : "#16202a",
          padding: 10,
          borderRadius: 10,
        },
        detailText: {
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
            <Ionicons name="mail" size={18} color={isLight ? "#ea580c" : "#fb923c"} />
          </View>
          <View>
            <Text style={s.cardTitle}>Postal Sovereign Suite</Text>
            <Text style={s.subHeader}>POMIS • NSC • Kisan Vikas Patra</Text>
          </View>
        </View>
        <View style={s.badge}>
          <Ionicons name="shield-checkmark" size={12} color={isLight ? "#c2410c" : "#fdba74"} />
          <Text style={s.badgeText}>Govt Backed</Text>
        </View>
      </View>

      {/* Tabs */}
      <View style={s.tabRow}>
        <Pressable
          style={[s.tabBtn, activeTab === "pomis" && s.tabBtnActive]}
          onPress={() => {
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            setActiveTab("pomis");
          }}
        >
          <Text style={[s.tabText, activeTab === "pomis" && s.tabTextActive]}>
            POMIS ({CURRENT_POMIS_RATE_PCT}%)
          </Text>
        </Pressable>
        <Pressable
          style={[s.tabBtn, activeTab === "nsc" && s.tabBtnActive]}
          onPress={() => {
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            setActiveTab("nsc");
          }}
        >
          <Text style={[s.tabText, activeTab === "nsc" && s.tabTextActive]}>
            NSC ({CURRENT_NSC_RATE_PCT}%)
          </Text>
        </Pressable>
        <Pressable
          style={[s.tabBtn, activeTab === "kvp" && s.tabBtnActive]}
          onPress={() => {
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            setActiveTab("kvp");
          }}
        >
          <Text style={[s.tabText, activeTab === "kvp" && s.tabTextActive]}>
            KVP ({CURRENT_KVP_RATE_PCT}%)
          </Text>
        </Pressable>
      </View>

      {/* Hero Display */}
      {activeTab === "pomis" && (
        <View style={s.heroBox}>
          <Text style={s.heroLabel}>MONTHLY SOVEREIGN PENSION CASH FLOW</Text>
          <Text style={s.heroValue}>₹{pomis.monthlyPayoutInr.toLocaleString("en-IN")}/mo</Text>
          <Text style={s.heroSub}>
            5-Year Interest: ₹{pomis.fiveYearTotalInterestPayoutInr.toLocaleString("en-IN")} • Principal 100% Safe
          </Text>
        </View>
      )}

      {activeTab === "nsc" && (
        <View style={s.heroBox}>
          <Text style={s.heroLabel}>5-YEAR COMPOUNDED MATURITY</Text>
          <Text style={s.heroValue}>₹{nsc.maturityCorpusInr.toLocaleString("en-IN")}</Text>
          <Text style={s.heroSub}>
            Interest: ₹{nsc.totalInterestEarnedInr.toLocaleString("en-IN")} ({nsc.wealthMultiplierRatio}x) • Sec 80C Reinvestment
          </Text>
        </View>
      )}

      {activeTab === "kvp" && (
        <View style={s.heroBox}>
          <Text style={s.heroLabel}>GUARANTEED 2X DOUBLING CORPUS</Text>
          <Text style={s.heroValue}>₹{kvp.maturityAmountInr.toLocaleString("en-IN")}</Text>
          <Text style={s.heroSub}>
            Doubles in {kvp.doublingYearsAndMonths} • Lock-in: 30 Months
          </Text>
        </View>
      )}

      {/* Deposit Presets */}
      <View style={s.chipsRow}>
        {[200000, 500000, 900000, 1500000].map((amt) => {
          const isActive = depositAmount === amt;
          return (
            <Pressable
              key={amt}
              style={[s.chip, isActive && s.chipActive]}
              onPress={() => {
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setDepositAmount(amt);
              }}
            >
              <Text style={[s.chipText, isActive && s.chipTextActive]}>
                ₹{(amt / 100000).toFixed(0)} Lakhs
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Explanatory Banner */}
      <View style={s.detailFooter}>
        <Ionicons name="information-circle" size={16} color={isLight ? "#c2410c" : "#fdba74"} />
        <Text style={s.detailText}>
          {activeTab === "pomis" && "Post Office Monthly Income Scheme provides steady monthly cash flow into your savings account."}
          {activeTab === "nsc" && "National Savings Certificate interest is deemed reinvested for years 1-4, qualifying for Sec 80C."}
          {activeTab === "kvp" && "Kisan Vikas Patra guarantees 100% principal doubling in 115 months, eligible for bank pledge."}
        </Text>
      </View>
    </View>
  );
}

