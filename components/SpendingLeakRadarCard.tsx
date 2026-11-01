import React, { useState } from "react";
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import * as Haptics from "expo-haptics";
import { Ionicons } from "@expo/vector-icons";
import {
  INITIAL_SPENDING_LEAKS,
  resolveSpendingLeak,
  runSpendingLeakScan,
  SpendingLeakItem,
} from "../lib/spendingLeakRadar";

export const SpendingLeakRadarCard: React.FC = () => {
  const [leaks, setLeaks] = useState<SpendingLeakItem[]>(INITIAL_SPENDING_LEAKS);
  const scanResult = runSpendingLeakScan(leaks);
  const activeCount = leaks.filter((l) => !l.isResolved).length;

  const handlePlugLeak = (id: string) => {
    try {
      if (Platform.OS !== "web") {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    } catch {}

    setLeaks((prev) => resolveSpendingLeak(prev, id));
  };

  const getSeverityBadge = (severity: SpendingLeakItem["severity"]) => {
    switch (severity) {
      case "high":
        return { color: "#F43F5E", bg: "rgba(244, 63, 94, 0.15)", label: "HIGH DRAIN" };
      case "medium":
        return { color: "#F59E0B", bg: "rgba(245, 158, 11, 0.15)", label: "MODERATE" };
      case "low":
      default:
        return { color: "#3B82F6", bg: "rgba(59, 130, 246, 0.15)", label: "MICRO" };
    }
  };

  return (
    <View style={styles.cardContainer}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.radarIconBox}>
            <Ionicons name="radio" size={18} color="#F43F5E" />
          </View>
          <View>
            <Text style={styles.title}>SPENDING LEAK RADAR</Text>
            <Text style={styles.subtitle}>Stealth Deductions • Micro-Drain Sentinel</Text>
          </View>
        </View>

        <View style={[styles.leakCountPill, activeCount === 0 && styles.leakZeroPill]}>
          <Text style={[styles.leakCountText, activeCount === 0 && { color: "#10B981" }]}>
            {activeCount === 0 ? "All Clear ✓" : `${activeCount} Leaks`}
          </Text>
        </View>
      </View>

      {/* Hero Savings Potential Banner */}
      <View style={styles.heroBanner}>
        <View style={styles.heroLeft}>
          <Text style={styles.heroLabel}>MONTHLY POTENTIAL LEAKAGE</Text>
          <Text style={styles.heroAmount}>
            ₹{scanResult.totalMonthlyDrain.toLocaleString("en-IN")}
            <Text style={styles.heroPerMonth}> / month</Text>
          </Text>
          <Text style={styles.heroAnnual}>
            Plugging these saves ≈ ₹{scanResult.annualPotentialSavings.toLocaleString("en-IN")}/yr
          </Text>
        </View>

        <View style={styles.radarVisualCircle}>
          <View style={styles.radarWaveOuter} />
          <View style={styles.radarWaveInner} />
          <Ionicons name="search" size={16} color="#F43F5E" />
        </View>
      </View>

      {/* Leaks List */}
      <View style={styles.leaksList}>
        {leaks.map((leak) => {
          const badge = getSeverityBadge(leak.severity);

          return (
            <View
              key={leak.id}
              style={[
                styles.leakItem,
                leak.isResolved && styles.leakItemResolved,
              ]}
            >
              <View style={styles.leakTopRow}>
                <View style={styles.leakTitleBox}>
                  <Text
                    style={[
                      styles.leakTitle,
                      leak.isResolved && styles.leakTextStrikethrough,
                    ]}
                  >
                    {leak.title}
                  </Text>
                  <Text style={styles.leakMerchant}>{leak.merchant}</Text>
                </View>

                <View style={[styles.severityTag, { backgroundColor: badge.bg }]}>
                  <Text style={[styles.severityText, { color: badge.color }]}>
                    {leak.isResolved ? "PLUGGED" : badge.label}
                  </Text>
                </View>
              </View>

              <Text style={styles.leakDesc}>{leak.description}</Text>

              <View style={styles.leakBottomRow}>
                <Text style={styles.impactText}>
                  Drain: <Text style={{ color: "#F87171", fontWeight: "800" }}>₹{leak.monthlyImpact}/mo</Text>
                </Text>

                {!leak.isResolved ? (
                  <Pressable
                    onPress={() => handlePlugLeak(leak.id)}
                    style={({ pressed }) => [
                      styles.plugButton,
                      pressed && { opacity: 0.8 },
                    ]}
                  >
                    <Ionicons name="checkmark-done" size={13} color="#FFFFFF" />
                    <Text style={styles.plugButtonText}>{leak.actionText}</Text>
                  </Pressable>
                ) : (
                  <View style={styles.pluggedPill}>
                    <Ionicons name="checkmark-circle" size={14} color="#10B981" />
                    <Text style={styles.pluggedText}>Resolved</Text>
                  </View>
                )}
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  cardContainer: {
    backgroundColor: "#111827",
    borderRadius: 22,
    padding: 16,
    marginHorizontal: 16,
    marginTop: 14,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    gap: 12,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  radarIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "rgba(244, 63, 94, 0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 12,
    fontWeight: "900",
    color: "#FFFFFF",
    letterSpacing: 0.6,
  },
  subtitle: {
    fontSize: 11,
    color: "#94A3B8",
    marginTop: 2,
  },
  leakCountPill: {
    backgroundColor: "rgba(244, 63, 94, 0.15)",
    borderWidth: 1,
    borderColor: "rgba(244, 63, 94, 0.3)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  leakZeroPill: {
    backgroundColor: "rgba(16, 185, 129, 0.15)",
    borderColor: "rgba(16, 185, 129, 0.3)",
  },
  leakCountText: {
    fontSize: 11,
    fontWeight: "800",
    color: "#F43F5E",
  },
  heroBanner: {
    flexDirection: "row",
    backgroundColor: "#0D131F",
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: "rgba(244, 63, 94, 0.2)",
    alignItems: "center",
    justifyContent: "space-between",
  },
  heroLeft: {
    flex: 1,
  },
  heroLabel: {
    fontSize: 10,
    fontWeight: "800",
    color: "#94A3B8",
    letterSpacing: 0.6,
  },
  heroAmount: {
    fontSize: 22,
    fontWeight: "900",
    color: "#F87171",
    marginTop: 2,
  },
  heroPerMonth: {
    fontSize: 12,
    fontWeight: "600",
    color: "#94A3B8",
  },
  heroAnnual: {
    fontSize: 11,
    color: "#34D399",
    fontWeight: "600",
    marginTop: 4,
  },
  radarVisualCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "rgba(244, 63, 94, 0.1)",
    borderWidth: 1,
    borderColor: "rgba(244, 63, 94, 0.4)",
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  radarWaveOuter: {
    position: "absolute",
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(244, 63, 94, 0.3)",
    borderStyle: "dashed",
  },
  radarWaveInner: {
    position: "absolute",
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "rgba(244, 63, 94, 0.2)",
  },
  leaksList: {
    gap: 10,
  },
  leakItem: {
    backgroundColor: "#0D131F",
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.06)",
    gap: 8,
  },
  leakItemResolved: {
    opacity: 0.5,
    backgroundColor: "rgba(255, 255, 255, 0.02)",
  },
  leakTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  leakTitleBox: {
    flex: 1,
  },
  leakTitle: {
    fontSize: 13,
    fontWeight: "800",
    color: "#F8FAFC",
  },
  leakMerchant: {
    fontSize: 11,
    color: "#94A3B8",
    marginTop: 2,
  },
  leakTextStrikethrough: {
    textDecorationLine: "line-through",
    color: "#64748B",
  },
  severityTag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  severityText: {
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 0.4,
  },
  leakDesc: {
    fontSize: 11,
    color: "#CBD5E1",
    lineHeight: 15,
  },
  leakBottomRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 4,
  },
  impactText: {
    fontSize: 11,
    color: "#94A3B8",
  },
  plugButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "#F43F5E",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  plugButtonText: {
    fontSize: 11,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  pluggedPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  pluggedText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#10B981",
  },
});

