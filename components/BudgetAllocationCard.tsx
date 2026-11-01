import React, { useMemo } from "react";
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import * as Haptics from "expo-haptics";
import { Ionicons } from "@expo/vector-icons";
import { Transaction } from "../lib/types";
import {
  calculateBudgetAllocation,
} from "../lib/budgetAllocationEngine";

interface BudgetAllocationCardProps {
  income?: number;
  transactions?: Transaction[];
}

export const BudgetAllocationCard: React.FC<BudgetAllocationCardProps> = ({
  income = 95000,
  transactions = [],
}) => {
  const report = useMemo(
    () => calculateBudgetAllocation(income > 0 ? income : 95000, transactions),
    [income, transactions]
  );

  const triggerHaptic = () => {
    try {
      if (Platform.OS !== "web") {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
    } catch {}
  };

  return (
    <View style={styles.cardContainer}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.iconBox}>
            <Ionicons name="pie-chart" size={18} color="#6366F1" />
          </View>
          <View>
            <Text style={styles.title}>50 / 30 / 20 BUDGET ALLOCATOR</Text>
            <Text style={styles.subtitle}>Zero-Based Cashflow Optimization</Text>
          </View>
        </View>

        <View style={styles.badge}>
          <Ionicons name="sparkles" size={11} color="#6366F1" />
          <Text style={styles.badgeText}>ZBB Active</Text>
        </View>
      </View>

      {/* Tri-Color Segmented Progress Bar */}
      <View style={styles.barContainer}>
        <View
          style={[
            styles.barSegment,
            { width: `${Math.max(5, report.needs.actualPct)}%`, backgroundColor: report.needs.color },
          ]}
        />
        <View
          style={[
            styles.barSegment,
            { width: `${Math.max(5, report.wants.actualPct)}%`, backgroundColor: report.wants.color },
          ]}
        />
        <View
          style={[
            styles.barSegment,
            { width: `${Math.max(5, report.savings.actualPct)}%`, backgroundColor: report.savings.color },
          ]}
        />
      </View>

      {/* Target Marker Legend */}
      <View style={styles.legendRow}>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: report.needs.color }]} />
          <Text style={styles.legendText}>Needs {report.needs.actualPct}% / 50%</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: report.wants.color }]} />
          <Text style={styles.legendText}>Wants {report.wants.actualPct}% / 30%</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: report.savings.color }]} />
          <Text style={styles.legendText}>Savings {report.savings.actualPct}% / 20%</Text>
        </View>
      </View>

      {/* Three Buckets Grid */}
      <View style={styles.bucketsGrid}>
        <View style={styles.bucketCard}>
          <Text style={[styles.bucketTitle, { color: report.needs.color }]}>NEEDS</Text>
          <Text style={styles.bucketAmount}>₹{report.needs.currentAmount.toLocaleString("en-IN")}</Text>
          <Text style={styles.bucketStatus}>
            {report.needs.status === "optimal" ? "Within 50%" : "Watch Target"}
          </Text>
        </View>

        <View style={styles.bucketCard}>
          <Text style={[styles.bucketTitle, { color: report.wants.color }]}>WANTS</Text>
          <Text style={styles.bucketAmount}>₹{report.wants.currentAmount.toLocaleString("en-IN")}</Text>
          <Text
            style={[
              styles.bucketStatus,
              report.wants.status === "exceeded" && { color: "#F43F5E" },
            ]}
          >
            {report.wants.status === "optimal" ? "Within 30%" : "Over Target"}
          </Text>
        </View>

        <View style={styles.bucketCard}>
          <Text style={[styles.bucketTitle, { color: report.savings.color }]}>SAVINGS</Text>
          <Text style={styles.bucketAmount}>₹{report.savings.currentAmount.toLocaleString("en-IN")}</Text>
          <Text style={[styles.bucketStatus, { color: "#10B981" }]}>
            {report.savings.actualPct >= 20 ? "Target Met" : "Boost SIP"}
          </Text>
        </View>
      </View>

      {/* Rebalance Advice Banner */}
      <Pressable style={styles.adviceBanner} onPress={triggerHaptic}>
        <Ionicons name="bulb-outline" size={15} color="#A5B4FC" />
        <Text style={styles.adviceText}>{report.rebalanceAdvice}</Text>
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  cardContainer: {
    backgroundColor: "rgba(15, 23, 42, 0.75)",
    borderWidth: 1,
    borderColor: "rgba(99, 102, 241, 0.25)",
    borderRadius: 20,
    padding: 16,
    marginHorizontal: 16,
    marginVertical: 10,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "rgba(99, 102, 241, 0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 11,
    fontWeight: "800",
    color: "#F8FAFC",
    letterSpacing: 0.5,
  },
  subtitle: {
    fontSize: 11,
    color: "#94A3B8",
  },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(99, 102, 241, 0.15)",
    borderColor: "rgba(99, 102, 241, 0.35)",
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  badgeText: {
    color: "#818CF8",
    fontSize: 10,
    fontWeight: "800",
  },
  barContainer: {
    height: 10,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    borderRadius: 5,
    flexDirection: "row",
    overflow: "hidden",
    marginBottom: 10,
  },
  barSegment: {
    height: "100%",
  },
  legendRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  legendDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  legendText: {
    fontSize: 10,
    color: "#94A3B8",
    fontWeight: "600",
  },
  bucketsGrid: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 12,
  },
  bucketCard: {
    flex: 1,
    backgroundColor: "rgba(255, 255, 255, 0.03)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.06)",
    borderRadius: 12,
    padding: 10,
    alignItems: "center",
  },
  bucketTitle: {
    fontSize: 10,
    fontWeight: "800",
    marginBottom: 4,
    letterSpacing: 0.5,
  },
  bucketAmount: {
    fontSize: 13,
    fontWeight: "800",
    color: "#F8FAFC",
    marginBottom: 2,
  },
  bucketStatus: {
    fontSize: 9,
    color: "#64748B",
    fontWeight: "600",
  },
  adviceBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "rgba(99, 102, 241, 0.08)",
    borderWidth: 1,
    borderColor: "rgba(99, 102, 241, 0.2)",
    borderRadius: 10,
    padding: 10,
  },
  adviceText: {
    fontSize: 11,
    color: "#C7D2FE",
    fontWeight: "600",
    flex: 1,
  },
});

