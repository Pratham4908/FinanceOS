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

export interface BarDataPoint {
  id: string;
  label: string;
  subLabel?: string;
  amount: number;
  highlight?: boolean;
  category?: string;
}

export interface InteractiveMoneylyBarChartProps {
  incomeTotal?: number;
  expenseTotal?: number;
  hideBalances?: boolean;
  onBarSelected?: (point: BarDataPoint) => void;
  onViewTransactions?: (periodLabel: string) => void;
}

const WEEKLY_EXPENSES: BarDataPoint[] = [
  { id: "w38", label: "W38", subLabel: "Sep 15 - 21", amount: 1420, category: "Groceries & Milk" },
  { id: "w39", label: "W39", subLabel: "Sep 22 - 28", amount: 2480, category: "Dining & Swiggy" },
  { id: "w40", label: "W40", subLabel: "Sep 29 - Oct 05", amount: 2150, category: "Fuel & Metro" },
  { id: "w41", label: "W41", subLabel: "Oct 06 - 12", amount: 1890, category: "Bills & Recharges" },
  { id: "w42", label: "W42", subLabel: "Oct 13 - 19", amount: 2640, category: "Shopping & Amazon" },
  { id: "w43", label: "W43", subLabel: "Oct 20 - 26", amount: 2980, category: "Festive Gifting" },
  { id: "w44", label: "W44", subLabel: "Oct 27 - Nov 02", amount: 3450, category: "Electronics EMI", highlight: true },
  { id: "w45", label: "W45", subLabel: "Nov 03 - 09", amount: 1720, category: "Essentials & Pharmacy" },
];

const WEEKLY_INCOME: BarDataPoint[] = [
  { id: "w38i", label: "W38", subLabel: "Sep 15 - 21", amount: 12500, category: "Consulting Payout" },
  { id: "w39i", label: "W39", subLabel: "Sep 22 - 28", amount: 3500, category: "Dividend & Interest" },
  { id: "w40i", label: "W40", subLabel: "Sep 29 - Oct 05", amount: 48000, category: "Monthly Salary Credit" },
  { id: "w41i", label: "W41", subLabel: "Oct 06 - 12", amount: 4200, category: "Cashback & Refunds" },
  { id: "w42i", label: "W42", subLabel: "Oct 13 - 19", amount: 8500, category: "Freelance Project" },
  { id: "w43i", label: "W43", subLabel: "Oct 20 - 26", amount: 2800, category: "Peer Reimbursement" },
  { id: "w44i", label: "W44", subLabel: "Oct 27 - Nov 02", amount: 52000, category: "Salary & Diwali Bonus", highlight: true },
  { id: "w45i", label: "W45", subLabel: "Nov 03 - 09", amount: 6400, category: "FD Interest Payout" },
];

const MONTHLY_EXPENSES: BarDataPoint[] = [
  { id: "m5", label: "May", subLabel: "May 2026", amount: 28500, category: "Rent & Utilities" },
  { id: "m6", label: "Jun", subLabel: "Jun 2026", amount: 34200, category: "Travel & Vacation" },
  { id: "m7", label: "Jul", subLabel: "Jul 2026", amount: 31000, category: "Insurance Renewal" },
  { id: "m8", label: "Aug", subLabel: "Aug 2026", amount: 39500, category: "Home Maintenance" },
  { id: "m9", label: "Sep", subLabel: "Sep 2026", amount: 27800, category: "Standard Monthly" },
  { id: "m10", label: "Oct", subLabel: "Oct 2026", amount: 42600, category: "Festive Shopping", highlight: true },
];

const MONTHLY_INCOME: BarDataPoint[] = [
  { id: "m5i", label: "May", subLabel: "May 2026", amount: 75000, category: "Salary & Bonus" },
  { id: "m6i", label: "Jun", subLabel: "Jun 2026", amount: 72000, category: "Monthly Salary" },
  { id: "m7i", label: "Jul", subLabel: "Jul 2026", amount: 81000, category: "Salary + Freelance" },
  { id: "m8i", label: "Aug", subLabel: "Aug 2026", amount: 74000, category: "Monthly Salary" },
  { id: "m9i", label: "Sep", subLabel: "Sep 2026", amount: 76500, category: "Salary + Consulting" },
  { id: "m10i", label: "Oct", subLabel: "Oct 2026", amount: 98000, category: "Salary + Festive Bonus", highlight: true },
];

const DAILY_EXPENSES: BarDataPoint[] = [
  { id: "d1", label: "Mon", subLabel: "Oct 28", amount: 450, category: "Morning Coffee & Metro" },
  { id: "d2", label: "Tue", subLabel: "Oct 29", amount: 780, category: "Groceries & Milk" },
  { id: "d3", label: "Wed", subLabel: "Oct 30", amount: 1250, category: "Fuel & Quick Mart" },
  { id: "d4", label: "Thu", subLabel: "Oct 31", amount: 620, category: "Dining & Lunch" },
  { id: "d5", label: "Fri", subLabel: "Nov 01", amount: 2450, category: "Dinner & Movies" },
  { id: "d6", label: "Sat", subLabel: "Nov 02", amount: 3100, category: "Weekend Outing", highlight: true },
  { id: "d7", label: "Sun", subLabel: "Nov 03", amount: 980, category: "Weekly Provisions" },
];

const DAILY_INCOME: BarDataPoint[] = [
  { id: "d1i", label: "Mon", subLabel: "Oct 28", amount: 2000, category: "Freelance Milestone" },
  { id: "d2i", label: "Tue", subLabel: "Oct 29", amount: 350, category: "Cashback Reward" },
  { id: "d3i", label: "Wed", subLabel: "Oct 30", amount: 0, category: "No inflow" },
  { id: "d4i", label: "Thu", subLabel: "Oct 31", amount: 52000, category: "Salary Credit", highlight: true },
  { id: "d5i", label: "Fri", subLabel: "Nov 01", amount: 1200, category: "Splitwise settlement" },
  { id: "d6i", label: "Sat", subLabel: "Nov 02", amount: 500, category: "Reward Points" },
  { id: "d7i", label: "Sun", subLabel: "Nov 03", amount: 0, category: "Weekend" },
];

export function InteractiveMoneylyBarChart({
  incomeTotal = 52000,
  expenseTotal = 1952.77,
  hideBalances = false,
  onBarSelected,
  onViewTransactions,
}: InteractiveMoneylyBarChartProps) {
  const [activeTab, setActiveTab] = useState<"expense" | "income">("expense");
  const [timeframe, setTimeframe] = useState<"Weekly" | "Monthly" | "Daily">("Weekly");
  const [selectedIndex, setSelectedIndex] = useState<number>(6); // Default to W44 or peak
  const [chartWidth, setChartWidth] = useState<number>(Dimensions.get("window").width - 64);
  const [isScrubbing, setIsScrubbing] = useState<boolean>(false);

  // Animated position for smooth tooltip tracking
  const tooltipAnimX = useRef(new Animated.Value(0)).current;
  const lastHapticIndex = useRef<number>(selectedIndex);

  // Pick dataset
  const dataset = useMemo(() => {
    if (timeframe === "Monthly") {
      return activeTab === "expense" ? MONTHLY_EXPENSES : MONTHLY_INCOME;
    }
    if (timeframe === "Daily") {
      return activeTab === "expense" ? DAILY_EXPENSES : DAILY_INCOME;
    }
    return activeTab === "expense" ? WEEKLY_EXPENSES : WEEKLY_INCOME;
  }, [timeframe, activeTab]);

  // Make sure selected index is within bounds
  const safeIndex = Math.min(Math.max(0, selectedIndex), dataset.length - 1);
  const activePoint = dataset[safeIndex] || dataset[0];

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
    if (timeframe === "Weekly") setTimeframe("Monthly");
    else if (timeframe === "Monthly") setTimeframe("Daily");
    else setTimeframe("Weekly");
    setSelectedIndex(0);
  };

  return (
    <View style={s.card}>
      {/* Segmented Income/Expense Toggle */}
      <View style={s.topHeaderRow}>
        <View style={s.togglePillContainer}>
          <Pressable
            style={[s.toggleTab, activeTab === "income" && s.toggleTabActiveIncome]}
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
        <Pressable style={s.timeframePill} onPress={handleTimeframeCycle}>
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
                {activeTab === "income" ? "+18.4% Total Inflow" : "-33% Total Expense"}
              </Text>
            </View>
            <Text style={s.subContextText}>vs last period</Text>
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
              {activePoint.category || "Top Expense"}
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
        {/* Horizontal Average Baseline */}
        <View style={[s.averageLine, { bottom: `${avgHeightPct}%` }]}>
          <View style={s.averageLineDash} />
          <Text style={s.averageLineTag}>
            Avg {formatCurrency(averageAmount, hideBalances)}
          </Text>
        </View>

        {/* Bar Columns */}
        <View style={s.barsRow}>
          {dataset.map((bar, idx) => {
            const isSelected = idx === safeIndex;
            const heightPct = Math.min(
              100,
              Math.max(12, Math.round((bar.amount / maxAmount) * 100))
            );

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
