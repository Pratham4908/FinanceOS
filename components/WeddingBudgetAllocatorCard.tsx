import React, { useState, useMemo } from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/constants/theme";
import { calculateWeddingBudget } from "@/lib/weddingBudgetAllocator";
import * as Haptics from "expo-haptics";

const BUDGET_PRESETS = [1500000, 2500000, 4000000];

export function WeddingBudgetAllocatorCard() {
  const { colors, isLight } = useTheme();
  const [targetBudget, setTargetBudget] = useState<number>(2500000);
  const [guests, setGuests] = useState<number>(350);

  const report = useMemo(
    () => calculateWeddingBudget({ totalTargetBudgetInr: targetBudget, expectedGuestCount: guests }),
    [targetBudget, guests]
  );

  const s = useMemo(
    () =>
      StyleSheet.create({
        container: {
          backgroundColor: isLight ? "#ffffff" : "#1b1419",
          borderRadius: 20,
          padding: 18,
          marginBottom: 16,
          borderWidth: 1,
          borderColor: isLight ? "#fbcfe8" : "#be185d",
          shadowColor: "#db2777",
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
          backgroundColor: isLight ? "#fdf2f8" : "#831843",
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
          backgroundColor: isLight ? "#fce7f3" : "#831843",
        },
        badgeText: {
          fontSize: 11,
          fontWeight: "800",
          color: isLight ? "#be185d" : "#f472b6",
        },
        heroBox: {
          backgroundColor: isLight ? "#fdf2f8" : "#370921",
          borderRadius: 14,
          padding: 14,
          alignItems: "center",
          marginBottom: 12,
          borderWidth: 1,
          borderColor: isLight ? "#fbcfe8" : "#9d174d",
        },
        heroLabel: {
          fontSize: 11,
          fontWeight: "700",
          color: isLight ? "#be185d" : "#f472b6",
          marginBottom: 2,
        },
        heroValue: {
          fontSize: 24,
          fontWeight: "800",
          color: isLight ? "#9d174d" : "#fbcfe8",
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
          backgroundColor: isLight ? "#f8fafc" : "#241822",
          padding: 10,
          borderRadius: 12,
          borderWidth: 1,
          borderColor: isLight ? "#e2e8f0" : "#3b2235",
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
          backgroundColor: isLight ? "#f1f5f9" : "#2b1c28",
        },
        chipActive: {
          backgroundColor: isLight ? "#fce7f3" : "#831843",
        },
        chipText: {
          fontSize: 11,
          fontWeight: "600",
          color: colors.secondary,
        },
        chipTextActive: {
          color: isLight ? "#be185d" : "#fbcfe8",
          fontWeight: "800",
        },
        bufferBanner: {
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
          backgroundColor: isLight ? "#eff6ff" : "#172554",
          padding: 10,
          borderRadius: 10,
        },
        bufferText: {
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
            <Ionicons name="heart" size={18} color={isLight ? "#db2777" : "#f472b6"} />
          </View>
          <View>
            <Text style={s.cardTitle}>Wedding Budget Matrix</Text>
            <Text style={s.subHeader}>Milestone Event Allocator</Text>
          </View>
        </View>
        <View style={s.badge}>
          <Ionicons name="sparkles" size={12} color={isLight ? "#be185d" : "#f472b6"} />
          <Text style={s.badgeText}>{report.budgetTierClassification}</Text>
        </View>
      </View>

      {/* Hero Cost per Guest */}
      <View style={s.heroBox}>
        <Text style={s.heroLabel}>TARGET COST PER GUEST</Text>
        <Text style={s.heroValue}>₹{report.costPerGuestInr.toLocaleString("en-IN")} / guest</Text>
        <Text style={s.heroSub}>
          {report.guestCount} Guests • Total Budget: ₹{report.totalBudgetInr.toLocaleString("en-IN")}
        </Text>
      </View>

      {/* 3 Key Allocations */}
      <View style={s.statsRow}>
        <View style={s.statBox}>
          <Text style={s.statBoxLabel}>Catering & Hall</Text>
          <Text style={s.statBoxVal}>₹{((report.allocations[0]?.allocatedAmountInr || 0) / 100000).toFixed(1)}L</Text>
        </View>
        <View style={s.statBox}>
          <Text style={s.statBoxLabel}>Gold Jewelry</Text>
          <Text style={s.statBoxVal}>₹{((report.allocations[1]?.allocatedAmountInr || 0) / 100000).toFixed(1)}L</Text>
        </View>
        <View style={s.statBox}>
          <Text style={s.statBoxLabel}>7% Buffer Shield</Text>
          <Text style={s.statBoxVal}>₹{(report.emergencyContingencyBufferInr / 1000).toFixed(0)}k</Text>
        </View>
      </View>

      {/* Budget Presets */}
      <View style={s.chipsRow}>
        {BUDGET_PRESETS.map((amt) => {
          const isActive = targetBudget === amt;
          return (
            <Pressable
              key={amt}
              style={[s.chip, isActive && s.chipActive]}
              onPress={() => {
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setTargetBudget(amt);
              }}
            >
              <Text style={[s.chipText, isActive && s.chipTextActive]}>
                ₹{(amt / 100000).toFixed(0)} Lakhs
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Buffer Advice Banner */}
      <View style={s.bufferBanner}>
        <Ionicons name="shield-checkmark" size={16} color={isLight ? "#1e40af" : "#93c5fd"} />
        <Text style={s.bufferText}>
          🛡️ ₹{report.emergencyContingencyBufferInr.toLocaleString("en-IN")} locked in emergency reserve to prevent wedding debt traps.
        </Text>
      </View>
    </View>
  );
}

