import React, { useState, useMemo } from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/constants/theme";
import { calculateCardMilestoneProgress } from "@/lib/cardMilestoneTracker";
import * as Haptics from "expo-haptics";

const CARDS_MILESTONES = [
  { name: "HDFC Regalia Gold", fee: 2500, threshold: 300000, current: 270000, days: 32 },
  { name: "Axis Atlas Card", fee: 5000, threshold: 400000, current: 360000, days: 45 },
  { name: "SBI Prime", fee: 2999, threshold: 300000, current: 310000, days: 80 },
];

export function CardMilestoneTrackerCard() {
  const { colors, isLight } = useTheme();
  const [selectedCard, setSelectedCard] = useState(CARDS_MILESTONES[0]);

  const report = useMemo(
    () =>
      calculateCardMilestoneProgress({
        cardName: selectedCard.name,
        annualFeeInr: selectedCard.fee,
        feeWaiverThresholdInr: selectedCard.threshold,
        currentYearSpendInr: selectedCard.current,
        anniversaryCycleDaysRemaining: selectedCard.days,
      }),
    [selectedCard]
  );

  const s = useMemo(
    () =>
      StyleSheet.create({
        container: {
          backgroundColor: isLight ? "#ffffff" : "#19151e",
          borderRadius: 20,
          padding: 18,
          marginBottom: 16,
          borderWidth: 1,
          borderColor: isLight ? "#fed7aa" : "#c2410c",
          shadowColor: "#f97316",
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
        statsRow: {
          flexDirection: "row",
          gap: 8,
          marginBottom: 12,
        },
        statBox: {
          flex: 1,
          backgroundColor: isLight ? "#f8fafc" : "#221926",
          padding: 10,
          borderRadius: 12,
          borderWidth: 1,
          borderColor: isLight ? "#e2e8f0" : "#38243e",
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
          backgroundColor: isLight ? "#f1f5f9" : "#2a1e2f",
        },
        chipActive: {
          backgroundColor: isLight ? "#ffedd5" : "#7c2d12",
        },
        chipText: {
          fontSize: 10,
          fontWeight: "600",
          color: colors.secondary,
        },
        chipTextActive: {
          color: isLight ? "#c2410c" : "#fed7aa",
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
            <Ionicons name="card" size={18} color={isLight ? "#ea580c" : "#fb923c"} />
          </View>
          <View>
            <Text style={s.cardTitle}>Card Milestone Sentinel</Text>
            <Text style={s.subHeader}>Fee Waiver & Voucher Watchdog</Text>
          </View>
        </View>
        <View style={s.badge}>
          <Ionicons name="flag" size={12} color={isLight ? "#c2410c" : "#fdba74"} />
          <Text style={s.badgeText}>{report.statusVerdict.split(" ")[0]}</Text>
        </View>
      </View>

      {/* Hero Remaining Spend */}
      <View style={s.heroBox}>
        <Text style={s.heroLabel}>REMAINING SPEND FOR 100% FEE WAIVER</Text>
        <Text style={s.heroValue}>
          {report.isFeeWaiverAchieved ? "WAIVED! ₹0" : `₹${report.remainingSpendForFeeWaiverInr.toLocaleString("en-IN")}`}
        </Text>
        <Text style={s.heroSub}>
          Spent ₹{report.currentSpendInr.toLocaleString("en-IN")} of ₹{report.feeWaiverThresholdInr.toLocaleString("en-IN")} ({report.progressPercentage}%) • {report.daysRemaining} days left
        </Text>
      </View>

      {/* Stats Grid */}
      <View style={s.statsRow}>
        <View style={s.statBox}>
          <Text style={s.statBoxLabel}>Annual Fee Saved</Text>
          <Text style={[s.statBoxVal, { color: isLight ? "#059669" : "#34d399" }]}>
            ₹{selectedCard.fee.toLocaleString("en-IN")}
          </Text>
        </View>
        <View style={s.statBox}>
          <Text style={s.statBoxLabel}>Daily Spend Pace</Text>
          <Text style={s.statBoxVal}>
            {report.dailySpendNeededToHitWaiverInr > 0 ? `₹${report.dailySpendNeededToHitWaiverInr}/day` : "Goal Met"}
          </Text>
        </View>
        <View style={s.statBox}>
          <Text style={s.statBoxLabel}>Cycle Days</Text>
          <Text style={s.statBoxVal}>{report.daysRemaining} Days</Text>
        </View>
      </View>

      {/* Card Switcher Chips */}
      <View style={s.chipsRow}>
        {CARDS_MILESTONES.map((card) => {
          const isActive = selectedCard.name === card.name;
          return (
            <Pressable
              key={card.name}
              style={[s.chip, isActive && s.chipActive]}
              onPress={() => {
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setSelectedCard(card);
              }}
            >
              <Text style={[s.chipText, isActive && s.chipTextActive]}>
                {card.name.split(" ")[1] || card.name}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={s.footerBanner}>
        <Ionicons name="sparkles" size={16} color={isLight ? "#166534" : "#86efac"} />
        <Text style={s.footerText}>
          {report.isFeeWaiverAchieved
            ? `Congratulations! ₹${selectedCard.fee.toLocaleString("en-IN")} annual fee will be automatically reversed on renewal.`
            : `Spend ₹${report.dailySpendNeededToHitWaiverInr}/day over the next ${report.daysRemaining} days to save ₹${selectedCard.fee.toLocaleString("en-IN")}.`}
        </Text>
      </View>
    </View>
  );
}

