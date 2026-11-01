import React, { useState, useMemo } from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/constants/theme";
import { monitorGstThreshold, BusinessType } from "@/lib/gstThresholdMonitor";
import * as Haptics from "expo-haptics";

const TURNOVER_PRESETS = [1200000, 1650000, 2200000];

export function GstThresholdCard() {
  const { colors, isLight } = useTheme();
  const [turnover, setTurnover] = useState<number>(1650000);
  const [bizType, setBizType] = useState<BusinessType>("services_freelancing");

  const report = useMemo(
    () =>
      monitorGstThreshold({
        currentFinancialYearTurnoverInr: turnover,
        businessType: bizType,
      }),
    [turnover, bizType]
  );

  const s = useMemo(
    () =>
      StyleSheet.create({
        container: {
          backgroundColor: isLight ? "#ffffff" : "#171822",
          borderRadius: 20,
          padding: 18,
          marginBottom: 16,
          borderWidth: 1,
          borderColor: isLight ? "#c7d2fe" : "#4338ca",
          shadowColor: "#6366f1",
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
          backgroundColor: isLight ? "#e0e7ff" : "#312e81",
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
          backgroundColor: isLight ? "#e0e7ff" : "#312e81",
        },
        badgeText: {
          fontSize: 11,
          fontWeight: "800",
          color: isLight ? "#4338ca" : "#c7d2fe",
        },
        heroBox: {
          backgroundColor: isLight ? "#eef2ff" : "#1e1b4b",
          borderRadius: 14,
          padding: 14,
          alignItems: "center",
          marginBottom: 12,
          borderWidth: 1,
          borderColor: isLight ? "#c7d2fe" : "#3730a3",
        },
        heroLabel: {
          fontSize: 11,
          fontWeight: "700",
          color: isLight ? "#4338ca" : "#c7d2fe",
          marginBottom: 2,
        },
        heroValue: {
          fontSize: 24,
          fontWeight: "800",
          color: isLight ? "#312e81" : "#e0e7ff",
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
          backgroundColor: isLight ? "#f8fafc" : "#1e2133",
          padding: 10,
          borderRadius: 12,
          borderWidth: 1,
          borderColor: isLight ? "#e2e8f0" : "#2d3452",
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
          backgroundColor: isLight ? "#f1f5f9" : "#242942",
        },
        chipActive: {
          backgroundColor: isLight ? "#e0e7ff" : "#4338ca",
        },
        chipText: {
          fontSize: 11,
          fontWeight: "600",
          color: colors.secondary,
        },
        chipTextActive: {
          color: isLight ? "#4338ca" : "#ffffff",
          fontWeight: "800",
        },
        footerBanner: {
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
          backgroundColor: isLight ? "#fffbeb" : "#451a03",
          padding: 10,
          borderRadius: 10,
        },
        footerText: {
          flex: 1,
          fontSize: 11,
          color: isLight ? "#b45309" : "#fde68a",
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
            <Ionicons name="receipt" size={18} color={isLight ? "#4f46e5" : "#818cf8"} />
          </View>
          <View>
            <Text style={s.cardTitle}>GST Turnover Sentinel</Text>
            <Text style={s.subHeader}>₹20L Services / ₹40L Goods Threshold</Text>
          </View>
        </View>
        <View style={s.badge}>
          <Ionicons name="speedometer-outline" size={12} color={isLight ? "#4338ca" : "#c7d2fe"} />
          <Text style={s.badgeText}>{report.thresholdConsumedPercentage}% Used</Text>
        </View>
      </View>

      {/* Hero Remaining Buffer */}
      <View style={s.heroBox}>
        <Text style={s.heroLabel}>REMAINING EXEMPTION BUFFER BEFORE GST</Text>
        <Text style={s.heroValue}>
          {report.isRegistrationMandatory
            ? "THRESHOLD EXCEEDED!"
            : `₹${report.remainingTurnoverBeforeMandatoryGstInr.toLocaleString("en-IN")}`}
        </Text>
        <Text style={s.heroSub}>
          Turnover: ₹{report.currentTurnoverInr.toLocaleString("en-IN")} of ₹{report.statutoryThresholdLimitInr.toLocaleString("en-IN")} limit
        </Text>
      </View>

      {/* Stats Grid */}
      <View style={s.statsRow}>
        <View style={s.statBox}>
          <Text style={s.statBoxLabel}>Turnover Used</Text>
          <Text style={s.statBoxVal}>{report.thresholdConsumedPercentage}%</Text>
        </View>
        <View style={s.statBox}>
          <Text style={s.statBoxLabel}>Statutory Limit</Text>
          <Text style={s.statBoxVal}>₹{(report.statutoryThresholdLimitInr / 100000).toFixed(0)} Lakhs</Text>
        </View>
        <View style={s.statBox}>
          <Text style={s.statBoxLabel}>Mandatory Status</Text>
          <Text
            style={[
              s.statBoxVal,
              { color: report.isRegistrationMandatory ? (isLight ? "#dc2626" : "#f87171") : (isLight ? "#059669" : "#34d399") },
            ]}
          >
            {report.isRegistrationMandatory ? "Required" : "Exempt"}
          </Text>
        </View>
      </View>

      {/* Turnover Presets */}
      <View style={s.chipsRow}>
        {TURNOVER_PRESETS.map((amt) => {
          const isActive = turnover === amt;
          return (
            <Pressable
              key={amt}
              style={[s.chip, isActive && s.chipActive]}
              onPress={() => {
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setTurnover(amt);
              }}
            >
              <Text style={[s.chipText, isActive && s.chipTextActive]}>
                ₹{(amt / 100000).toFixed(1)} Lakhs
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={s.footerBanner}>
        <Ionicons name="information-circle" size={16} color={isLight ? "#b45309" : "#fde68a"} />
        <Text style={s.footerText}>{report.recommendedAction}</Text>
      </View>
    </View>
  );
}

