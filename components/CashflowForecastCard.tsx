import React, { useState } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import * as Haptics from "expo-haptics";
import { Ionicons } from "@expo/vector-icons";
import { formatCurrency } from "../lib/finance";
import {
  CashFlowForecast,
  computeCashflowForecast,
} from "../lib/cashflowForecaster";

interface CashflowForecastCardProps {
  currentCash?: number;
  monthlyExpensesSoFar?: number;
  upcomingScheduledBills?: number;
  expenseRecordCount?: number;
}

export const CashflowForecastCard: React.FC<CashflowForecastCardProps> = ({
  currentCash = 0,
  monthlyExpensesSoFar = 0,
  upcomingScheduledBills = 0,
  expenseRecordCount = 0,
}) => {
  const [extraPlannedSpend, setExtraPlannedSpend] = useState<number>(0);

  const forecast: CashFlowForecast = computeCashflowForecast({
    currentCash: currentCash - extraPlannedSpend,
    monthlyExpensesSoFar,
    upcomingScheduledBills,
    minimumReserve: 0,
  });

  const handleSimulatePurchase = (amount: number) => {
    try {
      if (Platform.OS !== "web") {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
    } catch {}
    setExtraPlannedSpend((prev) => (prev === amount ? 0 : amount));
  };

  const getTrajectoryBadge = () => {
    switch (forecast.trajectory) {
      case "surplus":
        return { color: "#10B981", bg: "rgba(16, 185, 129, 0.15)", text: "HEALTHY SURPLUS" };
      case "balanced":
        return { color: "#F59E0B", bg: "rgba(245, 158, 11, 0.15)", text: "TIGHT BUFFER" };
      case "deficit_risk":
      default:
        return { color: "#F43F5E", bg: "rgba(244, 63, 94, 0.15)", text: "DEFICIT RISK" };
    }
  };

  const badge = getTrajectoryBadge();

  return (
    <View style={styles.cardContainer}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.iconBox}>
            <Ionicons name="trending-up" size={18} color="#38BDF8" />
          </View>
          <View>
            <Text style={styles.title}>CASH FLOW ESTIMATE</Text>
            <Text style={styles.subtitle}>Based on this month’s recorded expenses</Text>
          </View>
        </View>

        {expenseRecordCount > 0 && (
          <View style={[styles.statusTag, { backgroundColor: badge.bg }]}>
            <Text style={[styles.statusText, { color: badge.color }]}>{badge.text}</Text>
          </View>
        )}
      </View>

      {expenseRecordCount === 0 ? (
        <Text style={styles.messageText}>
          Add expense records to estimate month-end cash flow. The estimate uses recorded account balances and recurring payments due in the next 7 days; unrecorded income and bills are excluded.
        </Text>
      ) : (
      <>
      {/* Main Dual Metric Panel */}
      <View style={styles.dualPanel}>
        <View style={styles.panelBox}>
          <Text style={styles.panelLabel}>REMAINING CASH / DAY</Text>
          <Text style={styles.dailyAmount}>
            {formatCurrency(forecast.safeToSpendDaily)}
            <Text style={styles.perDayUnit}> / day</Text>
          </Text>
          <Text style={styles.panelNote}>{forecast.daysRemaining} days left in cycle</Text>
        </View>

        <View style={styles.divider} />

        <View style={styles.panelBox}>
          <Text style={styles.panelLabel}>ESTIMATED MONTH-END</Text>
          <Text
            style={[
              styles.projectedAmount,
              { color: forecast.projectedMonthEndBalance >= 0 ? "#34D399" : "#F87171" },
            ]}
          >
            {formatCurrency(forecast.projectedMonthEndBalance)}
          </Text>
          <Text style={styles.panelNote}>Recorded average: {formatCurrency(forecast.averageDailyBurn)}/day</Text>
        </View>
      </View>

      {/* Trajectory message */}
      <View style={styles.messageBox}>
        <Ionicons name="information-circle" size={15} color="#94A3B8" />
        <Text style={styles.messageText}>{forecast.statusMessage}</Text>
      </View>

      {/* Projection Mini-Timeline Bar Graph */}
      <View style={styles.timelineContainer}>
        <Text style={styles.timelineTitle}>ILLUSTRATIVE DAILY PROJECTION</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.timelineRow}>
          {forecast.projectionPoints.slice(0, 12).map((pt) => {
            const maxVal = forecast.currentCash > 0 ? forecast.currentCash : 1;
            const barHeight = Math.max(12, Math.round((pt.projectedBalance / maxVal) * 50));

            return (
              <View key={pt.dayOfMonth} style={styles.timelineCol}>
                <Text style={styles.timelineAmt}>
                  {pt.projectedBalance > 1000 ? `${Math.round(pt.projectedBalance / 1000)}k` : pt.projectedBalance}
                </Text>
                <View style={styles.barTrack}>
                  <View
                    style={[
                      styles.barItem,
                      { height: barHeight },
                      pt.isToday && styles.barToday,
                    ]}
                  />
                </View>
                <Text style={[styles.timelineDay, pt.isToday && styles.timelineDayActive]}>
                  {pt.isToday ? "Today" : `d${pt.dayOfMonth}`}
                </Text>
              </View>
            );
          })}
        </ScrollView>
      </View>

      {/* Local scenario only; this does not create a transaction. */}
      <View style={styles.simulatorBox}>
        <Text style={styles.simulatorTitle}>WHAT-IF ONLY · DOES NOT SAVE A TRANSACTION</Text>
        <View style={styles.simChipsRow}>
          {[
            { label: "+₹2,500 Dining", amount: 2500 },
            { label: "+₹8,000 Shopping", amount: 8000 },
            { label: "+₹15,000 Tech", amount: 15000 },
          ].map((chip) => {
            const isActive = extraPlannedSpend === chip.amount;
            return (
              <Pressable
                key={chip.amount}
                onPress={() => handleSimulatePurchase(chip.amount)}
                accessibilityRole="button"
                accessibilityState={{ selected: isActive }}
                accessibilityLabel={`${chip.label} hypothetical purchase`}
                style={[
                  styles.simChip,
                  isActive && styles.simChipActive,
                ]}
              >
                <Text style={[styles.simChipText, isActive && styles.simChipTextActive]}>
                  {chip.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
      </>
      )}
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
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "rgba(56, 189, 248, 0.14)",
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
  statusTag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  statusText: {
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 0.4,
  },
  dualPanel: {
    flexDirection: "row",
    backgroundColor: "#0D131F",
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.06)",
    alignItems: "center",
  },
  panelBox: {
    flex: 1,
    alignItems: "center",
  },
  divider: {
    width: 1,
    height: 40,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
  },
  panelLabel: {
    fontSize: 9,
    fontWeight: "800",
    color: "#94A3B8",
    letterSpacing: 0.5,
  },
  dailyAmount: {
    fontSize: 18,
    fontWeight: "900",
    color: "#38BDF8",
    marginTop: 2,
  },
  perDayUnit: {
    fontSize: 11,
    fontWeight: "600",
    color: "#94A3B8",
  },
  projectedAmount: {
    fontSize: 18,
    fontWeight: "900",
    marginTop: 2,
  },
  panelNote: {
    fontSize: 10,
    color: "#64748B",
    marginTop: 2,
  },
  messageBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "rgba(255, 255, 255, 0.03)",
    padding: 10,
    borderRadius: 10,
  },
  messageText: {
    flex: 1,
    fontSize: 11,
    color: "#94A3B8",
    lineHeight: 15,
  },
  timelineContainer: {
    backgroundColor: "#0D131F",
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.05)",
    gap: 8,
  },
  timelineTitle: {
    fontSize: 10,
    fontWeight: "800",
    color: "#64748B",
    letterSpacing: 0.5,
  },
  timelineRow: {
    gap: 12,
    alignItems: "flex-end",
    paddingTop: 6,
  },
  timelineCol: {
    alignItems: "center",
    gap: 4,
    width: 32,
  },
  timelineAmt: {
    fontSize: 9,
    fontWeight: "700",
    color: "#64748B",
  },
  barTrack: {
    height: 52,
    justifyContent: "flex-end",
  },
  barItem: {
    width: 14,
    backgroundColor: "rgba(56, 189, 248, 0.4)",
    borderRadius: 4,
  },
  barToday: {
    backgroundColor: "#38BDF8",
  },
  timelineDay: {
    fontSize: 9,
    color: "#64748B",
    fontWeight: "600",
  },
  timelineDayActive: {
    color: "#38BDF8",
    fontWeight: "800",
  },
  simulatorBox: {
    gap: 8,
  },
  simulatorTitle: {
    fontSize: 10,
    fontWeight: "800",
    color: "#64748B",
    letterSpacing: 0.5,
  },
  simChipsRow: {
    flexDirection: "row",
    gap: 8,
  },
  simChip: {
    flex: 1,
    paddingVertical: 7,
    paddingHorizontal: 8,
    borderRadius: 10,
    backgroundColor: "rgba(255, 255, 255, 0.04)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    alignItems: "center",
    justifyContent: "center",
  },
  simChipActive: {
    borderColor: "#38BDF8",
    backgroundColor: "rgba(56, 189, 248, 0.15)",
  },
  simChipText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#94A3B8",
  },
  simChipTextActive: {
    color: "#38BDF8",
    fontWeight: "800",
  },
});

