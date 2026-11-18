import React, { useEffect, useMemo, useState } from "react";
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
  CalendarDaySpend,
  DaySpendStatus,
  generateNoSpendMonthData,
} from "../lib/noSpendChallenge";
import { useFinanceStore } from "../lib/store";
import { formatCurrency } from "../lib/finance";

const WEEKDAYS = ["M", "T", "W", "T", "F", "S", "S"];

export const NoSpendCalendarHeatmapCard: React.FC = () => {
  const { transactions, budgets } = useFinanceStore();
  const year = new Date().getFullYear();
  const month = new Date().getMonth();
  const monthlyBudget = budgets.reduce((sum, budget) => sum + budget.monthlyLimit, 0);
  const data = useMemo(
    () => generateNoSpendMonthData(year, month, transactions, monthlyBudget),
    [year, month, transactions, monthlyBudget],
  );
  const [selectedDay, setSelectedDay] = useState<CalendarDaySpend | null>(null);
  const [statusFilter, setStatusFilter] = useState<DaySpendStatus | "all">("all");

  useEffect(() => {
    const pastDays = data.days.filter((day) => day.status !== "future");
    setSelectedDay(pastDays[pastDays.length - 1] || data.days[0] || null);
  }, [data]);

  const handleSelectDay = (day: CalendarDaySpend) => {
    try {
      if (Platform.OS !== "web") {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
    } catch {}
    setSelectedDay(day);
  };

  const getStatusColor = (status: DaySpendStatus) => {
    switch (status) {
      case "no_spend":
        return "#10B981"; // Emerald
      case "moderate":
        return "#F59E0B"; // Amber
      case "overspend":
        return "#F43F5E"; // Rose / Crimson
      case "future":
      default:
        return "rgba(255, 255, 255, 0.08)";
    }
  };

  const firstDayOfMonth = new Date(data.year, data.month, 1).getDay();
  // Adjust so Monday is 0 (Sunday is 6)
  const offset = firstDayOfMonth === 0 ? 6 : firstDayOfMonth - 1;
  const paddingCells = Array.from({ length: offset });

  return (
    <View style={styles.cardContainer}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.iconBox}>
            <Ionicons name="calendar" size={18} color="#10B981" />
          </View>
          <View>
            <Text style={styles.title}>LEDGER SPEND CALENDAR</Text>
            <Text style={styles.subtitle}>{data.monthName} {data.year} • Expenses recorded in this app</Text>
          </View>
        </View>

        <View style={styles.streakPill}>
          <Ionicons name="flame" size={13} color="#F59E0B" />
          <Text style={styles.streakText}>{data.currentNoSpendStreak}d without expense entries</Text>
        </View>
      </View>

      {/* Summary Stats Row */}
      <View style={styles.statsRow}>
        <View style={styles.statBox}>
          <Text style={[styles.statVal, { color: "#10B981" }]}>{data.noSpendDaysCount}d</Text>
          <Text style={styles.statLabel}>No entries</Text>
        </View>

        <View style={styles.statBox}>
          <Text style={[styles.statVal, { color: "#F59E0B" }]}>{data.moderateDaysCount + data.overspendDaysCount}d</Text>
          <Text style={styles.statLabel}>Spend logged</Text>
        </View>

        <View style={styles.statBox}>
          <Text style={[styles.statVal, { color: "#F43F5E" }]}>{data.overspendDaysCount}d</Text>
          <Text style={styles.statLabel}>Over daily budget</Text>
        </View>

        <View style={styles.statBox}>
          <Text style={[styles.statVal, { color: "#38BDF8" }]}>{formatCurrency(data.totalSpend)}</Text>
          <Text style={styles.statLabel}>Spend logged</Text>
        </View>
      </View>

      {/* Weekday Labels Header */}
      <View style={styles.weekdaysHeader}>
        {WEEKDAYS.map((w, idx) => (
          <Text key={idx} style={styles.weekdayLabel}>{w}</Text>
        ))}
      </View>

      {/* 7-Column Calendar Heatmap Grid */}
      <View style={styles.gridContainer}>
        {/* Leading empty offset padding */}
        {paddingCells.map((_, idx) => (
          <View key={`pad-${idx}`} style={styles.emptyGridCell} />
        ))}

        {/* Days */}
        {data.days.map((day) => {
          const isSelected = selectedDay?.date === day.date;
          const isFiltered = statusFilter !== "all" && day.status !== statusFilter;
          const color = getStatusColor(day.status);

          return (
            <Pressable
              key={day.date}
              style={[
                styles.gridCell,
                { backgroundColor: color },
                isSelected && styles.gridCellSelected,
                isFiltered && styles.gridCellDimmed,
              ]}
              onPress={() => handleSelectDay(day)}
              accessibilityRole="button"
              accessibilityLabel={`Day ${day.dayOfMonth}, ${day.status === "no_spend" ? "no expenses recorded" : day.status.replace("_", " ")}`}
            >
              <Text
                style={[
                  styles.gridCellText,
                  day.status === "future" && { color: "#64748B" },
                  day.status === "no_spend" && { color: "#000000" },
                ]}
              >
                {day.dayOfMonth}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Selected Day Inspection Drawer */}
      {selectedDay && (
        <View style={styles.dayDrawer}>
          <View style={styles.dayDrawerTop}>
            <View>
              <Text style={styles.dayDrawerDate}>
                Day {selectedDay.dayOfMonth} ({selectedDay.date})
              </Text>
              <Text style={styles.dayDrawerSub}>
                {selectedDay.status === "no_spend"
                  ? "No expenses recorded in this app. Other spending may be missing."
                  : selectedDay.status === "moderate"
                  ? `${formatCurrency(selectedDay.amountSpent)} recorded${selectedDay.budgetLimit > 0 ? " · Within estimated daily budget" : ""}`
                  : selectedDay.status === "overspend"
                    ? `${formatCurrency(selectedDay.amountSpent)} recorded · Above estimated daily budget`
                    : "Future date"}
              </Text>
            </View>

            <View
              style={[
                styles.statusBadge,
                { backgroundColor: getStatusColor(selectedDay.status) + "25" },
              ]}
            >
              <View
                style={[
                  styles.statusBadgeDot,
                  { backgroundColor: getStatusColor(selectedDay.status) },
                ]}
              />
              <Text
                style={[
                  styles.statusBadgeText,
                  { color: getStatusColor(selectedDay.status) },
                ]}
              >
                {selectedDay.status === "no_spend"
                  ? "NO ENTRIES"
                  : selectedDay.status.toUpperCase()}
              </Text>
            </View>
          </View>
        </View>
      )}

      {/* Filter Bar */}
      <View style={styles.filterRow}>
        {(["all", "no_spend", "overspend"] as const).map((f) => (
          <Pressable
            key={f}
            style={[
              styles.filterChip,
              statusFilter === f && styles.filterChipActive,
            ]}
            onPress={() => setStatusFilter(f)}
            accessibilityRole="button"
            accessibilityLabel={`Filter ${f}`}
          >
            <Text
              style={[
                styles.filterChipText,
                statusFilter === f && styles.filterChipTextActive,
              ]}
            >
              {f === "all" ? "All Days" : f === "no_spend" ? "No entries" : "Over budget"}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  cardContainer: {
    backgroundColor: "#111625",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    padding: 16,
    marginVertical: 12,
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
    backgroundColor: "rgba(16, 185, 129, 0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 12,
    fontWeight: "800",
    color: "#F8FAFC",
    letterSpacing: 0.5,
  },
  subtitle: {
    fontSize: 11,
    color: "#94A3B8",
    marginTop: 1,
  },
  streakPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(245, 158, 11, 0.12)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(245, 158, 11, 0.25)",
  },
  streakText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#F59E0B",
  },
  statsRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 14,
  },
  statBox: {
    flex: 1,
    backgroundColor: "rgba(255, 255, 255, 0.03)",
    borderRadius: 10,
    padding: 8,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.05)",
  },
  statVal: {
    fontSize: 13,
    fontWeight: "800",
  },
  statLabel: {
    fontSize: 9,
    fontWeight: "700",
    color: "#64748B",
    marginTop: 2,
  },
  weekdaysHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 6,
    paddingHorizontal: 4,
  },
  weekdayLabel: {
    width: 34,
    textAlign: "center",
    fontSize: 10,
    fontWeight: "800",
    color: "#64748B",
  },
  gridContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: 6,
    marginBottom: 14,
  },
  emptyGridCell: {
    width: 34,
    height: 34,
  },
  gridCell: {
    width: 34,
    height: 34,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  gridCellSelected: {
    borderWidth: 2,
    borderColor: "#FFFFFF",
    transform: [{ scale: 1.08 }],
  },
  gridCellDimmed: {
    opacity: 0.25,
  },
  gridCellText: {
    fontSize: 11,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  dayDrawer: {
    backgroundColor: "rgba(255, 255, 255, 0.04)",
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    marginBottom: 10,
  },
  dayDrawerTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  dayDrawerDate: {
    fontSize: 13,
    fontWeight: "700",
    color: "#F8FAFC",
  },
  dayDrawerSub: {
    fontSize: 11,
    color: "#94A3B8",
    marginTop: 2,
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  statusBadgeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusBadgeText: {
    fontSize: 9,
    fontWeight: "800",
  },
  filterRow: {
    flexDirection: "row",
    gap: 6,
  },
  filterChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: "rgba(255, 255, 255, 0.04)",
  },
  filterChipActive: {
    backgroundColor: "rgba(16, 185, 129, 0.2)",
  },
  filterChipText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#94A3B8",
  },
  filterChipTextActive: {
    color: "#10B981",
  },
});

