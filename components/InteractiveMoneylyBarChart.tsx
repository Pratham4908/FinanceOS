import React, { useMemo, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  LayoutChangeEvent,
  PanResponder,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import * as Haptics from "expo-haptics";
import { Ionicons } from "@expo/vector-icons";
import { formatCurrency } from "@/lib/finance";
import { Transaction } from "@/lib/types";

export interface BarDataPoint {
  id: string;
  label: string;
  subLabel?: string;
  amount: number;
  highlight?: boolean;
  category?: string;
}

export interface InteractiveMoneylyBarChartProps {
  transactions: Transaction[];
  incomeTotal?: number;
  expenseTotal?: number;
  hideBalances?: boolean;
  onBarSelected?: (point: BarDataPoint) => void;
  onViewTransactions?: (periodLabel: string) => void;
}

const formatDay = (date: Date) => date.toLocaleDateString("en-IN", { day: "numeric", month: "short" });

export function buildTransactionPeriodData(
  transactions: Transaction[],
  timeframe: "Weekly" | "Monthly" | "Daily",
  activeTab: "expense" | "income",
  referenceDate = new Date(),
): BarDataPoint[] {
  const income = activeTab === "income";
  const matchingRows = transactions.filter((transaction) => {
    const typeMatches = income
      ? transaction.type === "income" || transaction.type === "refund"
      : transaction.type === "expense" || transaction.type === "fee";
    return typeMatches && Number.isFinite(new Date(transaction.date).getTime());
  });

  let periods: Array<{ start: Date; end: Date; label: string }>;
  if (timeframe === "Monthly") {
    periods = Array.from({ length: 6 }, (_, index) => {
      const offset = 5 - index;
      const start = new Date(referenceDate.getFullYear(), referenceDate.getMonth() - offset, 1);
      const end = new Date(start.getFullYear(), start.getMonth() + 1, 1);
      return { start, end, label: start.toLocaleDateString("en-IN", { month: "short" }) };
    });
  } else if (timeframe === "Daily") {
    periods = Array.from({ length: 7 }, (_, index) => {
      const offset = 6 - index;
      const start = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate() - offset);
      const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 1);
      return { start, end, label: start.toLocaleDateString("en-IN", { weekday: "short" }) };
    });
  } else {
    const today = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate());
    const mondayOffset = (today.getDay() + 6) % 7;
    const currentMonday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - mondayOffset);
    periods = Array.from({ length: 8 }, (_, index) => {
      const offset = 7 - index;
      const start = new Date(currentMonday.getFullYear(), currentMonday.getMonth(), currentMonday.getDate() - offset * 7);
      const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 7);
      return { start, end, label: formatDay(start) };
    });
  }

  return periods.map(({ start, end, label }) => {
    const rows = matchingRows.filter((transaction) => {
      const date = new Date(transaction.date);
      return date >= start && date < end;
    });
    const amount = rows.reduce((sum, transaction) => sum + transaction.amount, 0);
    const categoryTotals = new Map<string, number>();
    rows.forEach((transaction) => {
      const category = transaction.category || "Other";
      categoryTotals.set(category, (categoryTotals.get(category) || 0) + transaction.amount);
    });
    const category = [...categoryTotals.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
    const lastDay = new Date(end.getFullYear(), end.getMonth(), end.getDate() - 1);
    return {
      id: `${timeframe}-${start.toISOString()}`,
      label,
      subLabel: `${formatDay(start)} – ${formatDay(lastDay)}`,
      amount,
      category: category || (amount > 0 ? "Recorded transactions" : "No transactions"),
    };
  });
}

export function InteractiveMoneylyBarChart({
  transactions,
  incomeTotal = 0,
  expenseTotal = 0,
  hideBalances = false,
  onBarSelected,
  onViewTransactions,
}: InteractiveMoneylyBarChartProps) {
  const [activeTab, setActiveTab] = useState<"expense" | "income">("expense");
  const [timeframe, setTimeframe] = useState<"Weekly" | "Monthly" | "Daily">("Weekly");
  const [selectedIndex, setSelectedIndex] = useState<number>(7);
  const [chartWidth, setChartWidth] = useState<number>(Dimensions.get("window").width - 64);
  const [isScrubbing, setIsScrubbing] = useState<boolean>(false);

  // Animated position for smooth tooltip tracking
  const tooltipAnimX = useRef(new Animated.Value(0)).current;
  const lastHapticIndex = useRef<number>(selectedIndex);

  // Build each chart period from transactions saved in the local ledger.
  const dataset = useMemo(() => {
    return buildTransactionPeriodData(transactions, timeframe, activeTab);
  }, [transactions, timeframe, activeTab]);

  // Make sure selected index is within bounds
  const safeIndex = Math.min(Math.max(0, selectedIndex), dataset.length - 1);
  const activePoint = dataset[safeIndex] || { id: "empty", label: "", amount: 0, category: "No transactions" };

  // Calculate maximum value for relative bar heights
  const maxAmount = useMemo(() => {
    const max = Math.max(...dataset.map((d) => d.amount));
    return max > 0 ? max : 1;
  }, [dataset]);

  // Calculate average benchmark
  const averageAmount = useMemo(() => {
    const sum = dataset.reduce((acc, cur) => acc + cur.amount, 0);
    return Math.round(sum / dataset.length);
  }, [dataset]);

  const avgHeightPct = Math.min(100, Math.max(15, Math.round((averageAmount / maxAmount) * 100)));

  // Update animated tooltip X position whenever index or width changes
  const updateBarSelection = (idx: number, triggerHaptic = true) => {
    const clamped = Math.min(Math.max(0, idx), dataset.length - 1);
    setSelectedIndex(clamped);

    if (triggerHaptic && clamped !== lastHapticIndex.current) {
      lastHapticIndex.current = clamped;
      void Haptics.selectionAsync();
    }

    if (onBarSelected) {
      onBarSelected(dataset[clamped]);
    }

    // Animate tooltip to center of that bar column
    if (chartWidth > 0 && dataset.length > 0) {
      const colWidth = chartWidth / dataset.length;
      const targetX = clamped * colWidth + colWidth / 2;
      Animated.spring(tooltipAnimX, {
        toValue: targetX,
        friction: 8,
        tension: 40,
        useNativeDriver: false,
      }).start();
    }
  };

  // PanResponder to track finger dragging across bars horizontally
  const chartLayoutRef = useRef<{ x: number; width: number }>({ x: 0, width: 0 });
  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (evt) => {
          setIsScrubbing(true);
          const touchX = evt.nativeEvent.locationX;
          const colWidth = chartWidth / dataset.length;
          const touchedIndex = Math.floor(touchX / colWidth);
          updateBarSelection(touchedIndex, true);
        },
        onPanResponderMove: (evt) => {
          const touchX = evt.nativeEvent.locationX;
          const colWidth = chartWidth / dataset.length;
          const touchedIndex = Math.floor(touchX / colWidth);
          updateBarSelection(touchedIndex, true);
        },
        onPanResponderRelease: () => {
          setIsScrubbing(false);
        },
        onPanResponderTerminate: () => {
          setIsScrubbing(false);
        },
      }),
    [chartWidth, dataset.length]
  );

  const handleLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w > 0) {
      setChartWidth(w);
      const colWidth = w / dataset.length;
      tooltipAnimX.setValue(safeIndex * colWidth + colWidth / 2);
    }
  };

  // Trend vs Average
  const diffFromAvg = activePoint.amount - averageAmount;
  const pctFromAvg = averageAmount > 0 ? Math.round((diffFromAvg / averageAmount) * 100) : 0;
  const isAboveAvg = diffFromAvg > 0;

  // Cycle timeframe on pill press
  const handleTimeframeCycle = () => {
    void Haptics.selectionAsync();
    if (timeframe === "Weekly") {
      setTimeframe("Monthly");
      setSelectedIndex(5);
    } else if (timeframe === "Monthly") {
      setTimeframe("Daily");
      setSelectedIndex(6);
    } else {
      setTimeframe("Weekly");
      setSelectedIndex(7);
    }
  };

  const hasPeriodData = dataset.some((point) => point.amount > 0);

  return (
    <View style={s.card}>
      {/* Segmented Income/Expense Toggle */}
      <View style={s.topHeaderRow}>
        <View style={s.togglePillContainer}>
          <Pressable
            style={[s.toggleTab, activeTab === "income" && s.toggleTabActiveIncome]}
            accessibilityRole="button"
            accessibilityLabel="Show income chart"
            accessibilityState={{ selected: activeTab === "income" }}
            onPress={() => {
              void Haptics.selectionAsync();
              setActiveTab("income");
            }}
          >
            <Ionicons
              name="arrow-down-circle-outline"
              size={13}
              color={activeTab === "income" ? "#064E3B" : "#94A3B8"}
              style={{ marginRight: 4 }}
            />
            <Text
              style={[
                s.toggleTabText,
                activeTab === "income" && s.toggleTabTextActiveIncome,
              ]}
            >
              Income
            </Text>
          </Pressable>

          <Pressable
            style={[s.toggleTab, activeTab === "expense" && s.toggleTabActiveExpense]}
            accessibilityRole="button"
            accessibilityLabel="Show expense chart"
            accessibilityState={{ selected: activeTab === "expense" }}
            onPress={() => {
              void Haptics.selectionAsync();
              setActiveTab("expense");
            }}
          >
            <Ionicons
              name="arrow-up-circle-outline"
              size={13}
              color={activeTab === "expense" ? "#052e16" : "#94A3B8"}
              style={{ marginRight: 4 }}
            />
            <Text
              style={[
                s.toggleTabText,
                activeTab === "expense" && s.toggleTabTextActiveExpense,
              ]}
            >
              Expense
            </Text>
          </Pressable>
        </View>

        {/* Timeframe Selector Pill */}
        <Pressable
          style={s.timeframePill}
          onPress={handleTimeframeCycle}
          accessibilityRole="button"
          accessibilityLabel={`Change chart period. Current period: ${timeframe}.`}
        >
          <Ionicons name="calendar-outline" size={12} color="#10B981" />
          <Text style={s.timeframePillText}>{timeframe}</Text>
          <Ionicons name="swap-horizontal" size={11} color="#6EE7B7" />
        </Pressable>
      </View>

      {/* Main Amount & Trend Header */}
      <View style={s.amountRow}>
        <View>
          <Text style={s.totalAmountText}>
            {formatCurrency(
              activeTab === "income" ? incomeTotal : expenseTotal,
              hideBalances
            )}
          </Text>
          <View style={s.trendRow}>
            <View
              style={[
                s.trendBadge,
                activeTab === "income" ? s.trendBadgeIncome : s.trendBadgeExpense,
              ]}
            >
              <Ionicons
                name={activeTab === "income" ? "trending-up" : "arrow-down"}
                size={11}
                color={activeTab === "income" ? "#10B981" : "#10B981"}
              />
              <Text style={s.trendText}>
                {activeTab === "income" ? "Income recorded" : "Expenses recorded"}
              </Text>
            </View>
            <Text style={s.subContextText}>this month</Text>
          </View>
        </View>

        {/* Live Scrub Cursor Badge */}
        <View style={s.cursorInfoBadge}>
          <Text style={s.cursorDateLabel}>
            {activePoint.label} {activePoint.subLabel ? `(${activePoint.subLabel})` : ""}
          </Text>
          <Text style={s.cursorAmountText}>
            {formatCurrency(activePoint.amount, hideBalances)}
          </Text>
        </View>
      </View>

      {/* Dynamic Floating Tooltip */}
      <View style={s.tooltipTrackContainer}>
        <Animated.View
          style={[
            s.floatingTooltip,
            {
              transform: [{ translateX: tooltipAnimX }],
            },
          ]}
        >
          <View style={s.tooltipBubble}>
            <Text style={s.tooltipTitle}>
              {activePoint.category || "No category details"}
            </Text>
            <Text style={s.tooltipValue}>
              {formatCurrency(activePoint.amount, hideBalances)}
            </Text>
            <View style={s.tooltipDiffBadge}>
              <Text
                style={[
                  s.tooltipDiffText,
                  { color: isAboveAvg ? (activeTab === "income" ? "#34D399" : "#F87171") : "#34D399" },
                ]}
              >
                {isAboveAvg ? `+${pctFromAvg}%` : `${pctFromAvg}%`} vs avg
              </Text>
            </View>
          </View>
          {/* Caret Triangle */}
          <View style={s.tooltipCaret} />
        </Animated.View>
      </View>

      {/* Interactive Bar Chart Area */}
      <View
        style={s.chartArea}
        onLayout={handleLayout}
        {...panResponder.panHandlers}
      >
        {!hasPeriodData && (
          <Text style={s.emptyChartText}>No {activeTab} records for this {timeframe.toLowerCase()} period.</Text>
        )}
        {/* Horizontal Average Baseline */}
        {hasPeriodData && <View style={[s.averageLine, { bottom: `${avgHeightPct}%` }]}>
          <View style={s.averageLineDash} />
          <Text style={s.averageLineTag}>
            Avg {formatCurrency(averageAmount, hideBalances)}
          </Text>
        </View>}

        {/* Bar Columns */}
        <View style={s.barsRow}>
          {dataset.map((bar, idx) => {
            const isSelected = idx === safeIndex;
            const heightPct = bar.amount > 0
              ? Math.min(100, Math.max(12, Math.round((bar.amount / maxAmount) * 100)))
              : 0;

            // Active bar palette
            const barFillColor =
              activeTab === "income"
                ? isSelected
                  ? "#F59E0B"
                  : "#10B981"
                : isSelected
                ? "#34D399"
                : bar.amount > averageAmount * 1.3
                ? "#10B981"
                : "#059669";

            return (
              <Pressable
                key={bar.id}
                style={s.barColumn}
                onPress={() => updateBarSelection(idx, true)}
                accessibilityRole="button"
                accessibilityLabel={`${timeframe} ${bar.subLabel || bar.label}: ${activeTab} ${formatCurrency(bar.amount, hideBalances)}`}
                accessibilityState={{ selected: isSelected }}
              >
                <View style={s.barTrack}>
                  <View
                    style={[
                      s.barFill,
                      {
                        height: `${heightPct}%`,
                        backgroundColor: barFillColor,
                        opacity: isSelected ? 1 : isScrubbing ? 0.45 : 0.75,
                        shadowColor: isSelected ? "#34D399" : "transparent",
                        shadowOffset: { width: 0, height: 0 },
                        shadowOpacity: isSelected ? 0.8 : 0,
                        shadowRadius: isSelected ? 8 : 0,
                        elevation: isSelected ? 4 : 0,
                      },
                    ]}
                  >
                    {/* Glowing Cap on Top of Bar */}
                    {isSelected && <View style={s.barGlowCap} />}
                  </View>
                </View>

                {/* Bar X-Axis Label */}
                <Text
                  style={[
                    s.barLabel,
                    isSelected && s.barLabelSelected,
                  ]}
                >
                  {bar.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Scrub Helper Hint */}
      <View style={s.scrubFooterRow}>
        <View style={s.scrubHint}>
          <Ionicons name="finger-print" size={12} color="#10B981" />
          <Text style={s.scrubHintText}>
            Drag finger horizontally across bars to inspect details
          </Text>
        </View>

        {onViewTransactions && (
          <Pressable
            style={s.viewDetailsBtn}
            onPress={() => onViewTransactions(activePoint.label)}
            accessibilityRole="button"
            accessibilityLabel={`View transactions for ${activePoint.subLabel || activePoint.label}`}
          >
            <Text style={s.viewDetailsText}>View Tx</Text>
            <Ionicons name="chevron-forward" size={11} color="#34D399" />
          </Pressable>
        )}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  card: {
    backgroundColor: "#0F172A",
    borderColor: "rgba(16, 185, 129, 0.22)",
    borderWidth: 1,
    borderRadius: 24,
    padding: 18,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 14,
    elevation: 6,
  },
  topHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  togglePillContainer: {
    flexDirection: "row",
    backgroundColor: "rgba(255, 255, 255, 0.06)",
    borderRadius: 14,
    padding: 3,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
  },
  toggleTab: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 11,
  },
  toggleTabActiveIncome: {
    backgroundColor: "#F59E0B",
  },
  toggleTabActiveExpense: {
    backgroundColor: "#10B981",
  },
  toggleTabText: {
    fontSize: 11.5,
    fontWeight: "700",
    color: "#94A3B8",
  },
  toggleTabTextActiveIncome: {
    color: "#451A03",
    fontWeight: "900",
  },
  toggleTabTextActiveExpense: {
    color: "#052E16",
    fontWeight: "900",
  },
  timeframePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(16, 185, 129, 0.12)",
    borderWidth: 1,
    borderColor: "rgba(16, 185, 129, 0.3)",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  timeframePillText: {
    fontSize: 11,
    fontWeight: "800",
    color: "#34D399",
  },
  amountRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 8,
  },
  totalAmountText: {
    fontSize: 24,
    fontWeight: "900",
    color: "#FFFFFF",
    letterSpacing: -0.5,
  },
  trendRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 4,
  },
  trendBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  trendBadgeExpense: {
    backgroundColor: "rgba(16, 185, 129, 0.16)",
  },
  trendBadgeIncome: {
    backgroundColor: "rgba(245, 158, 11, 0.16)",
  },
  trendText: {
    fontSize: 10.5,
    fontWeight: "800",
    color: "#10B981",
  },
  subContextText: {
    fontSize: 10,
    color: "#64748B",
    fontWeight: "600",
  },
  cursorInfoBadge: {
    alignItems: "flex-end",
    backgroundColor: "rgba(255, 255, 255, 0.04)",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.06)",
  },
  cursorDateLabel: {
    fontSize: 10,
    fontWeight: "700",
    color: "#94A3B8",
  },
  cursorAmountText: {
    fontSize: 13,
    fontWeight: "900",
    color: "#34D399",
    marginTop: 1,
  },
  tooltipTrackContainer: {
    height: 48,
    position: "relative",
    justifyContent: "center",
    marginBottom: 4,
  },
  floatingTooltip: {
    position: "absolute",
    marginLeft: -65, // centers 130px tooltip over X
    alignItems: "center",
    width: 130,
  },
  tooltipBubble: {
    backgroundColor: "#1E293B",
    borderRadius: 10,
    paddingVertical: 4,
    paddingHorizontal: 8,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#34D399",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 5,
  },
  tooltipTitle: {
    fontSize: 9,
    fontWeight: "700",
    color: "#94A3B8",
    textAlign: "center",
  },
  tooltipValue: {
    fontSize: 11.5,
    fontWeight: "900",
    color: "#FFFFFF",
    marginTop: 1,
  },
  tooltipDiffBadge: {
    marginTop: 1,
  },
  tooltipDiffText: {
    fontSize: 8.5,
    fontWeight: "800",
  },
  tooltipCaret: {
    width: 0,
    height: 0,
    backgroundColor: "transparent",
    borderStyle: "solid",
    borderLeftWidth: 5,
    borderRightWidth: 5,
    borderTopWidth: 5,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
    borderTopColor: "#34D399",
  },
  chartArea: {
    height: 125,
    position: "relative",
    justifyContent: "flex-end",
    paddingTop: 10,
  },
  emptyChartText: {
    position: "absolute",
    top: 42,
    left: 0,
    right: 0,
    zIndex: 3,
    textAlign: "center",
    color: "#94A3B8",
    fontSize: 11,
    fontWeight: "700",
  },
  averageLine: {
    position: "absolute",
    left: 0,
    right: 0,
    flexDirection: "row",
    alignItems: "center",
    zIndex: 1,
  },
  averageLineDash: {
    flex: 1,
    height: 1,
    borderStyle: "dashed",
    borderWidth: 0.8,
    borderColor: "rgba(148, 163, 184, 0.3)",
  },
  averageLineTag: {
    fontSize: 8.5,
    fontWeight: "700",
    color: "#94A3B8",
    backgroundColor: "#0F172A",
    paddingHorizontal: 4,
    marginLeft: 4,
  },
  barsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    height: "100%",
    zIndex: 2,
  },
  barColumn: {
    flex: 1,
    alignItems: "center",
    height: "100%",
    justifyContent: "flex-end",
  },
  barTrack: {
    width: 18,
    height: 95,
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderRadius: 7,
    justifyContent: "flex-end",
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.04)",
  },
  barFill: {
    width: "100%",
    borderRadius: 6,
    position: "relative",
  },
  barGlowCap: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: "#A7F3D0",
    borderRadius: 6,
  },
  barLabel: {
    fontSize: 9.5,
    fontWeight: "700",
    color: "#64748B",
    marginTop: 6,
  },
  barLabelSelected: {
    color: "#34D399",
    fontWeight: "900",
  },
  scrubFooterRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "rgba(255, 255, 255, 0.06)",
  },
  scrubHint: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    flex: 1,
  },
  scrubHintText: {
    fontSize: 9.5,
    color: "#94A3B8",
    fontWeight: "600",
  },
  viewDetailsBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: "rgba(16, 185, 129, 0.12)",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  viewDetailsText: {
    fontSize: 10,
    fontWeight: "800",
    color: "#34D399",
  },
});
