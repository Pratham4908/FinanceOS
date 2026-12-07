import React, { useMemo, useState } from "react";
import {
  PanResponder,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import * as Haptics from "expo-haptics";
import { Ionicons } from "@expo/vector-icons";
import { ThemeColors, useTheme } from "@/constants/theme";
import { formatINR } from "@/lib/finance";
import { getTransactionWeekKey, getTransactionWeekLabel, transactionCashFlowDirection } from "@/lib/transactionFilters";
import { Transaction } from "@/lib/types";

export type TimelineResolution = "daily" | "weekly" | "monthly";

export interface TimelineHeatmapViewProps {
  transactions: Transaction[];
  currentResolution: TimelineResolution;
  onResolutionChange: (res: TimelineResolution) => void;
  selectedDate: string | null;
  onSelectDate: (dateStr: string | null) => void;
  selectedWeek: string | null;
  onSelectWeek: (weekLabel: string | null) => void;
  hideBalances?: boolean;
}

export function TimelineHeatmapView({
  transactions,
  currentResolution,
  onResolutionChange,
  selectedDate,
  onSelectDate,
  selectedWeek,
  onSelectWeek,
  hideBalances = false,
}: TimelineHeatmapViewProps) {
  const { colors, isLight } = useTheme();
  const s = useMemo(() => createStyles(colors, isLight), [colors, isLight]);
  // Calendar month state
  const [currentYear, setCurrentYear] = useState(() => new Date().getFullYear());
  const [currentMonth, setCurrentMonth] = useState(() => new Date().getMonth());

  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ];

  // Aggregate daily expenses map: "YYYY-MM-DD" -> { total: number, count: number }
  const dailySpendMap = useMemo(() => {
    const map = new Map<string, { total: number; count: number; incomeTotal: number }>();

    transactions.forEach((tx) => {
      const d = new Date(tx.date);
      if (!Number.isFinite(d.getTime())) return;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
        d.getDate()
      ).padStart(2, "0")}`;

      const cur = map.get(key) || { total: 0, count: 0, incomeTotal: 0 };
      const direction = transactionCashFlowDirection(tx);
      if (direction === "expense") {
        cur.total += tx.amount;
      } else if (direction === "income") {
        cur.incomeTotal += tx.amount;
      }
      cur.count += 1;
      map.set(key, cur);
    });

    return map;
  }, [transactions]);

  // Generate calendar grid for current year & month
  const calendarCells = useMemo(() => {
    const firstDay = new Date(currentYear, currentMonth, 1).getDay(); // 0 = Sun
    // Adjust so Mon = 0, Sun = 6
    const startOffset = firstDay === 0 ? 6 : firstDay - 1;
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();

    const cells: { day: number | null; dateKey: string | null; spend: number; count: number }[] = [];

    // Empty lead cells
    for (let i = 0; i < startOffset; i++) {
      cells.push({ day: null, dateKey: null, spend: 0, count: 0 });
    }

    // Days in current month
    for (let d = 1; d <= daysInMonth; d++) {
      const dateKey = `${currentYear}-${String(currentMonth + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      const record = dailySpendMap.get(dateKey) || { total: 0, count: 0 };
      cells.push({
        day: d,
        dateKey,
        spend: record.total,
        count: record.count,
      });
    }

    return cells;
  }, [currentYear, currentMonth, dailySpendMap]);

  // Aggregate weekly clusters
  const weeklyClusters = useMemo(() => {
    const map = new Map<
      string,
      {
        weekKey: string;
        weekLabel: string;
        dateRange: string;
        expense: number;
        income: number;
        count: number;
        topCategories: Set<string>;
      }
    >();

    transactions.forEach((tx) => {
      const d = new Date(tx.date);
      const weekKey = getTransactionWeekKey(d);
      if (!weekKey) return;
      const weekLabel = getTransactionWeekLabel(weekKey);

      const cur = map.get(weekKey) || {
        weekKey,
        weekLabel,
        dateRange: `${d.toLocaleDateString("en-IN", { month: "short" })} Cluster`,
        expense: 0,
        income: 0,
        count: 0,
        topCategories: new Set<string>(),
      };

      const direction = transactionCashFlowDirection(tx);
      if (direction === "expense") cur.expense += tx.amount;
      if (direction === "income") cur.income += tx.amount;
      cur.count += 1;
      if (tx.category) cur.topCategories.add(tx.category);

      map.set(weekKey, cur);
    });

    return Array.from(map.values()).sort((a, b) => b.weekKey.localeCompare(a.weekKey));
  }, [transactions]);

  // Color helper for heatmap cells
  const getCellColor = (spend: number) => {
    if (spend === 0) return isLight ? colors.surface : "rgba(255, 255, 255, 0.04)";
    if (spend < 500) return "rgba(16, 185, 129, 0.28)";
    if (spend < 2000) return "rgba(16, 185, 129, 0.58)";
    if (spend < 5000) return colors.green;
    return colors.red; // Peak spend alert
  };

  const handlePrevMonth = () => {
    void Haptics.selectionAsync();
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear((y) => y - 1);
    } else {
      setCurrentMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    void Haptics.selectionAsync();
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear((y) => y + 1);
    } else {
      setCurrentMonth((m) => m + 1);
    }
  };

  // Two-finger pinch simulation handler
  const initialTouchDistance = React.useRef<number | null>(null);
  const panResponder = React.useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: (evt) => evt.nativeEvent.touches.length === 2,
      onMoveShouldSetPanResponder: (evt) => evt.nativeEvent.touches.length === 2,
      onPanResponderMove: (evt) => {
        const touches = evt.nativeEvent.touches;
        if (touches.length === 2) {
          const dx = touches[0].pageX - touches[1].pageX;
          const dy = touches[0].pageY - touches[1].pageY;
          const distance = Math.sqrt(dx * dx + dy * dy);

          if (!initialTouchDistance.current) {
            initialTouchDistance.current = distance;
          } else {
            const diff = distance - initialTouchDistance.current;
            if (diff > 50) {
              // Zoom in (monthly -> weekly -> daily)
              if (currentResolution === "monthly") {
                onResolutionChange("weekly");
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              } else if (currentResolution === "weekly") {
                onResolutionChange("daily");
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              }
              initialTouchDistance.current = null;
            } else if (diff < -50) {
              // Pinch out (daily -> weekly -> monthly)
              if (currentResolution === "daily") {
                onResolutionChange("weekly");
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              } else if (currentResolution === "weekly") {
                onResolutionChange("monthly");
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              }
              initialTouchDistance.current = null;
            }
          }
        }
      },
      onPanResponderRelease: () => {
        initialTouchDistance.current = null;
      },
    })
  ).current;

  return (
    <View style={s.card} {...panResponder.panHandlers}>
      {/* ZOOM RESOLUTION BAR */}
      <View style={s.zoomBar}>
        <View style={s.zoomLeftLabelRow}>
          <Ionicons name="expand-outline" size={13} color={colors.green} />
          <Text style={s.zoomTitle}>Timeline Resolution</Text>
        </View>

        <View style={s.resolutionPills}>
          <Pressable
            style={[
              s.resPill,
              currentResolution === "daily" && s.resPillActive,
            ]}
            onPress={() => {
              void Haptics.selectionAsync();
              onResolutionChange("daily");
            }}
          >
            <Ionicons
              name="list"
              size={12}
              color={currentResolution === "daily" ? colors.onPrimary : colors.secondary}
            />
            <Text
              style={[
                s.resPillText,
                currentResolution === "daily" && s.resPillTextActive,
              ]}
            >
              Daily
            </Text>
          </Pressable>

          <Pressable
            style={[
              s.resPill,
              currentResolution === "weekly" && s.resPillActive,
            ]}
            onPress={() => {
              void Haptics.selectionAsync();
              onResolutionChange("weekly");
            }}
          >
            <Ionicons
              name="layers"
              size={12}
              color={currentResolution === "weekly" ? colors.onPrimary : colors.secondary}
            />
            <Text
              style={[
                s.resPillText,
                currentResolution === "weekly" && s.resPillTextActive,
              ]}
            >
              Weekly
            </Text>
          </Pressable>

          <Pressable
            style={[
              s.resPill,
              currentResolution === "monthly" && s.resPillActive,
            ]}
            onPress={() => {
              void Haptics.selectionAsync();
              onResolutionChange("monthly");
            }}
          >
            <Ionicons
              name="grid"
              size={12}
              color={currentResolution === "monthly" ? colors.onPrimary : colors.secondary}
            />
            <Text
              style={[
                s.resPillText,
                currentResolution === "monthly" && s.resPillTextActive,
              ]}
            >
              Monthly
            </Text>
          </Pressable>
        </View>
      </View>

      {/* MONTHLY HEATMAP VIEW */}
      {currentResolution === "monthly" && (
        <View style={s.heatmapContainer}>
          {/* Month Selector */}
          <View style={s.monthNavRow}>
            <Pressable onPress={handlePrevMonth} style={s.monthNavBtn}>
              <Ionicons name="chevron-back" size={16} color={colors.secondary} />
            </Pressable>
            <Text style={s.monthTitle}>
              {monthNames[currentMonth]} {currentYear}
            </Text>
            <Pressable onPress={handleNextMonth} style={s.monthNavBtn}>
              <Ionicons name="chevron-forward" size={16} color={colors.secondary} />
            </Pressable>
          </View>

          {/* Day of Week Headers */}
          <View style={s.dowRow}>
            {["M", "T", "W", "T", "F", "S", "S"].map((dow, idx) => (
              <Text key={idx} style={s.dowText}>
                {dow}
              </Text>
            ))}
          </View>

          {/* Calendar Grid */}
          <View style={s.gridContainer}>
            {calendarCells.map((cell, idx) => {
              if (cell.day === null) {
                return <View key={idx} style={s.emptyCell} />;
              }

              const isSelected = selectedDate === cell.dateKey;
              const cellColor = getCellColor(cell.spend);

              return (
                <Pressable
                  key={idx}
                  style={[
                    s.dayCell,
                    { backgroundColor: cellColor },
                    isSelected && s.dayCellSelected,
                  ]}
                  onPress={() => {
                    void Haptics.selectionAsync();
                    if (isSelected) {
                      onSelectDate(null);
                    } else {
                      onSelectDate(cell.dateKey);
                    }
                  }}
                >
                  <Text
                    style={[
                      s.dayNumber,
                      cell.spend > 2000 && { color: "#FFFFFF", fontWeight: "900" },
                    ]}
                  >
                    {cell.day}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Heatmap Legend */}
          <View style={s.legendRow}>
            <Text style={s.legendLabel}>Less</Text>
            <View style={[s.legendBox, { backgroundColor: isLight ? colors.surface : "rgba(255, 255, 255, 0.05)" }]} />
            <View style={[s.legendBox, { backgroundColor: "rgba(16, 185, 129, 0.28)" }]} />
            <View style={[s.legendBox, { backgroundColor: "rgba(16, 185, 129, 0.58)" }]} />
            <View style={[s.legendBox, { backgroundColor: colors.green }]} />
            <View style={[s.legendBox, { backgroundColor: colors.red }]} />
            <Text style={s.legendLabel}>More</Text>
          </View>

          {/* Selected Date Info Card */}
          {selectedDate && (
            <View style={s.selectedDateCard}>
              <View style={{ flex: 1 }}>
                <Text style={s.selectedDateTitle}>{selectedDate}</Text>
                <Text style={s.selectedDateSub}>
                  Spent: {formatINR(dailySpendMap.get(selectedDate)?.total || 0)} •{" "}
                  {dailySpendMap.get(selectedDate)?.count || 0} transactions
                </Text>
              </View>
              <Pressable
                style={s.clearDateBtn}
                onPress={() => onSelectDate(null)}
              >
                <Ionicons name="close-circle" size={16} color={colors.secondary} />
                <Text style={s.clearDateText}>Clear</Text>
              </Pressable>
            </View>
          )}
        </View>
      )}

      {/* WEEKLY CLUSTERS VIEW */}
      {currentResolution === "weekly" && (
        <View style={s.weeklyContainer}>
          <Text style={s.clusterHeaderTitle}>Weekly Expenditure Clusters</Text>
          <View style={s.weeklyCardsStack}>
            {weeklyClusters.map((cluster) => {
              const isSelected = selectedWeek === cluster.weekKey;

              return (
                <Pressable
                  key={cluster.weekKey}
                  style={[
                    s.weeklyClusterCard,
                    isSelected && s.weeklyClusterCardSelected,
                  ]}
                  onPress={() => {
                    void Haptics.selectionAsync();
                    onSelectWeek(isSelected ? null : cluster.weekKey);
                  }}
                >
                  <View style={s.clusterHeader}>
                    <View style={s.weekTag}>
                      <Text style={s.weekTagText}>{cluster.weekLabel}</Text>
                    </View>
                    <Text style={s.clusterCountText}>
                      {cluster.count} transactions
                    </Text>
                  </View>

                  <View style={s.clusterAmountRow}>
                    <View>
                      <Text style={s.clusterAmountLabel}>Debits</Text>
                      <Text style={s.clusterExpenseText}>
                        -{hideBalances ? "••••" : formatINR(cluster.expense)}
                      </Text>
                    </View>

                    {cluster.income > 0 && (
                      <View style={{ alignItems: "flex-end" }}>
                        <Text style={s.clusterAmountLabel}>Credits</Text>
                        <Text style={s.clusterIncomeText}>
                          +{hideBalances ? "••••" : formatINR(cluster.income)}
                        </Text>
                      </View>
                    )}
                  </View>

                  {/* Categories Pills */}
                  <View style={s.clusterCatRow}>
                    {Array.from(cluster.topCategories)
                      .slice(0, 3)
                      .map((cat, i) => (
                        <View key={i} style={s.clusterCatPill}>
                          <Text style={s.clusterCatText}>{cat}</Text>
                        </View>
                      ))}
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>
      )}
    </View>
  );
}

const createStyles = (colors: ThemeColors, isLight: boolean) => StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderColor: isLight ? colors.border : "rgba(16, 185, 129, 0.22)",
    borderWidth: 1,
    borderRadius: 20,
    padding: 14,
    marginBottom: 16,
  },
  zoomBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  zoomLeftLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  zoomTitle: {
    fontSize: 11,
    fontWeight: "800",
    color: colors.secondary,
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  resolutionPills: {
    flexDirection: "row",
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 2,
    borderWidth: 1,
    borderColor: colors.border,
  },
  resPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 10,
  },
  resPillActive: {
    backgroundColor: colors.green,
  },
  resPillText: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.secondary,
  },
  resPillTextActive: {
    color: colors.onPrimary,
    fontWeight: "900",
  },
  heatmapContainer: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  monthNavRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
    paddingHorizontal: 8,
  },
  monthNavBtn: {
    padding: 4,
  },
  monthTitle: {
    fontSize: 14,
    fontWeight: "900",
    color: colors.text,
  },
  dowRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginBottom: 6,
  },
  dowText: {
    width: 32,
    textAlign: "center",
    fontSize: 10.5,
    fontWeight: "800",
    color: colors.muted,
  },
  gridContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-around",
    gap: 5,
  },
  emptyCell: {
    width: 34,
    height: 34,
  },
  dayCell: {
    width: 34,
    height: 34,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.border,
  },
  dayCellSelected: {
    borderColor: colors.primary,
    borderWidth: 2,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 6,
    elevation: 4,
  },
  dayNumber: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.secondary,
  },
  legendRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 4,
    marginTop: 12,
  },
  legendLabel: {
    fontSize: 9.5,
    color: colors.muted,
    fontWeight: "700",
    marginHorizontal: 4,
  },
  legendBox: {
    width: 12,
    height: 12,
    borderRadius: 3,
  },
  selectedDateCard: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: colors.surfaceBlue,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: 12,
    padding: 10,
    marginTop: 12,
  },
  selectedDateTitle: {
    fontSize: 12,
    fontWeight: "800",
    color: colors.primary,
  },
  selectedDateSub: {
    fontSize: 10.5,
    color: colors.secondary,
    fontWeight: "600",
    marginTop: 2,
  },
  clearDateBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    padding: 4,
  },
  clearDateText: {
    fontSize: 11,
    color: colors.secondary,
    fontWeight: "700",
  },
  weeklyContainer: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  clusterHeaderTitle: {
    fontSize: 11.5,
    fontWeight: "800",
    color: colors.secondary,
    marginBottom: 10,
    textTransform: "uppercase",
  },
  weeklyCardsStack: {
    gap: 10,
  },
  weeklyClusterCard: {
    backgroundColor: colors.cardElevated,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  weeklyClusterCardSelected: {
    borderColor: colors.green,
    backgroundColor: colors.lightGreen,
  },
  clusterHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  weekTag: {
    backgroundColor: colors.lightGreen,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  weekTagText: {
    fontSize: 11,
    fontWeight: "800",
    color: colors.green,
  },
  clusterCountText: {
    fontSize: 10.5,
    color: colors.muted,
    fontWeight: "700",
  },
  clusterAmountRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  clusterAmountLabel: {
    fontSize: 10,
    color: colors.muted,
    fontWeight: "600",
  },
  clusterExpenseText: {
    fontSize: 15,
    fontWeight: "900",
    color: colors.text,
    marginTop: 2,
  },
  clusterIncomeText: {
    fontSize: 15,
    fontWeight: "900",
    color: colors.green,
    marginTop: 2,
  },
  clusterCatRow: {
    flexDirection: "row",
    gap: 6,
  },
  clusterCatPill: {
    backgroundColor: colors.surface,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  clusterCatText: {
    fontSize: 9.5,
    color: colors.secondary,
    fontWeight: "700",
  },
});
