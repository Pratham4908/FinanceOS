import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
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

export interface InteractiveFluidArcGaugeProps {
  actualSpent: number;
  totalBudget: number;
  periodLabel?: string;
  hideBalances?: boolean;
  onAddSpendingPress?: () => void;
  onTopUpPress?: () => void;
}

export function InteractiveFluidArcGauge({
  actualSpent,
  totalBudget,
  periodLabel = new Date().toLocaleDateString(undefined, {
    month: "short",
    year: "numeric",
  }),
  hideBalances = false,
  onAddSpendingPress,
  onTopUpPress,
}: InteractiveFluidArcGaugeProps) {
  const actualPct = totalBudget > 0 ? Math.round((actualSpent / totalBudget) * 100) : 0;
  const [currentPct, setCurrentPct] = useState(actualPct);
  const [isSimulating, setIsSimulating] = useState(false);

  const fillAnim = useRef(new Animated.Value(actualPct)).current;
  const lastHapticPct = useRef(actualPct);

  useEffect(() => {
    if (!isSimulating) {
      setCurrentPct(actualPct);
      Animated.spring(fillAnim, {
        toValue: actualPct,
        friction: 7,
        tension: 30,
        useNativeDriver: false,
      }).start();
    }
  }, [actualSpent, totalBudget, actualPct, isSimulating]);

  const updateScrub = (pct: number) => {
    const clamped = Math.max(5, Math.min(150, Math.round(pct)));
    setCurrentPct(clamped);
    setIsSimulating(true);
    fillAnim.setValue(clamped);

    // Haptic tick every 5%
    if (Math.abs(clamped - lastHapticPct.current) >= 5) {
      lastHapticPct.current = clamped;
      void Haptics.selectionAsync();
    }
  };

  const handleReset = () => {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setIsSimulating(false);
    setCurrentPct(actualPct);
    Animated.spring(fillAnim, {
      toValue: actualPct,
      friction: 7,
      tension: 35,
      useNativeDriver: false,
    }).start();
  };

  // PanResponder to track dragging across the arc width
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (evt) => {
        const x = evt.nativeEvent.locationX;
        const width = 240;
        const pct = (x / width) * 120;
        updateScrub(pct);
      },
      onPanResponderMove: (evt, gestureState) => {
        const width = 240;
        const startX = evt.nativeEvent.locationX;
        const currentX = Math.max(0, Math.min(width, startX + gestureState.dx));
        const pct = (currentX / width) * 120;
        updateScrub(pct);
      },
      onPanResponderRelease: () => {
        // Keep simulated value so user can explore
      },
    })
  ).current;

  // Colors based on percentage
  const isOverBudget = currentPct > 100;
  const isWarning = currentPct >= 80 && !isOverBudget;

  const activeColor = isOverBudget
    ? "#F43F5E"
    : isWarning
    ? "#F59E0B"
    : "#10B981";

  const simulatedAmount = (currentPct / 100) * totalBudget;

  return (
    <View style={styles.card}>
      {/* Header with Title and Mode */}
      <View style={styles.cardHeaderRow}>
        <Text style={styles.headerTitle}>Monthly Expense</Text>
        {isSimulating ? (
          <Pressable
            style={styles.resetBadge}
            onPress={handleReset}
            accessibilityRole="button"
            accessibilityLabel="Reset spending forecast"
          >
            <Ionicons name="refresh" size={11} color="#10B981" />
            <Text style={styles.resetBadgeText}>Reset Simulation</Text>
          </Pressable>
        ) : (
          <View style={styles.liveBadge}>
            <View style={styles.liveDot} />
            <Text style={styles.liveBadgeText}>From ledger</Text>
          </View>
        )}
      </View>

      {/* Semicircular Curved Horseshoe Arc Container */}
      <View style={styles.arcOuterWrapper} {...(totalBudget > 0 ? panResponder.panHandlers : {})}>
        {/* Background Track Arc */}
        <View style={styles.curvedTrackShape}>
          {/* Animated Fill Layer */}
          <Animated.View
            style={[
              styles.curvedFillShape,
              {
                borderColor: activeColor,
                opacity: fillAnim.interpolate({
                  inputRange: [0, 10, 100],
                  outputRange: [0.3, 0.7, 1],
                }),
                transform: [
                  {
                    rotate: fillAnim.interpolate({
                      inputRange: [0, 150],
                      outputRange: ["-180deg", "-30deg"],
                    }),
                  },
                ],
              },
            ]}
          />
        </View>

        {/* Center Readout Content */}
        <Pressable
          style={styles.arcCenterContent}
          onLongPress={handleReset}
          accessible
          accessibilityRole={totalBudget > 0 ? "adjustable" : "summary"}
          accessibilityLabel="Monthly spending forecast"
          accessibilityHint={totalBudget > 0 ? "Adjust the forecast by five percentage points." : "Add a budget to enable a spending forecast."}
          accessibilityValue={
            totalBudget > 0
              ? { min: 5, max: 150, now: currentPct, text: `${currentPct}% of monthly budget` }
              : { text: `${formatCurrency(actualSpent, hideBalances)} spent this month` }
          }
          accessibilityActions={
            totalBudget > 0
              ? [
                  { name: "increment", label: "Increase forecast" },
                  { name: "decrement", label: "Decrease forecast" },
                ]
              : []
          }
          onAccessibilityAction={(event) => {
            if (event.nativeEvent.actionName === "increment") updateScrub(currentPct + 5);
            if (event.nativeEvent.actionName === "decrement") updateScrub(currentPct - 5);
          }}
        >
          <Text style={styles.cashOutLabel}>{totalBudget > 0 ? "Budget Used" : "Spent This Month"}</Text>
          <View style={{ flexDirection: "row", alignItems: "baseline", gap: 2 }}>
            <Text style={[styles.cashOutPct, { color: activeColor }]}>
              {totalBudget > 0 ? `${currentPct}%` : "—"}
            </Text>
          </View>
          <Text style={styles.cashOutSub}>
            {totalBudget > 0
              ? `Spent ${formatCurrency(simulatedAmount, hideBalances)} of ${formatCurrency(totalBudget, hideBalances)}`
              : `${formatCurrency(actualSpent, hideBalances)} recorded this month`}
          </Text>

          {isOverBudget ? (
            <View style={styles.statusPillAlert}>
              <Ionicons name="alert-circle" size={11} color="#F43F5E" />
              <Text style={styles.statusPillAlertText}>Over Budget</Text>
            </View>
          ) : isWarning ? (
            <View style={styles.statusPillWarning}>
              <Ionicons name="warning" size={11} color="#F59E0B" />
              <Text style={styles.statusPillWarningText}>Near Limit (80%+)</Text>
            </View>
          ) : isSimulating ? (
            <View style={styles.statusPillHealthy}>
              <Ionicons name="sparkles" size={11} color="#10B981" />
              <Text style={styles.statusPillHealthyText}>Drag to simulate</Text>
            </View>
          ) : null}
        </Pressable>
      </View>

      {/* Touch scrubber guidance pill */}
      <View style={styles.scrubberHintBar}>
        <Ionicons name="swap-horizontal" size={12} color="rgba(255, 255, 255, 0.4)" />
        <Text style={styles.scrubberHintText}>
          {isSimulating
            ? "Drag along the arc to forecast spending"
            : "Touch & drag arc to forecast spending"}
        </Text>
      </View>

      {/* Budget Metadata Row */}
      <View style={styles.budgetMetaRow}>
        <View>
          <Text style={styles.budgetMetaLabel}>Budget</Text>
          <Text style={styles.budgetMetaValue}>{periodLabel}</Text>
        </View>
        <View style={{ alignItems: "flex-end" }}>
          <Text style={styles.budgetMetaLabel}>Total Budget</Text>
          <Text style={styles.budgetMetaValue}>
            {formatCurrency(totalBudget, hideBalances)}
          </Text>
        </View>
      </View>

      {/* Action Buttons: Add Spending & Top Up */}
      <View style={styles.actionsRow}>
        <Pressable
          style={styles.addSpendingBtn}
          accessibilityRole="button"
          accessibilityLabel="Add spending transaction"
          onPress={() => {
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            onAddSpendingPress?.();
          }}
        >
          <Ionicons name="add-circle" size={18} color="#052E16" />
          <Text style={styles.addSpendingBtnText}>Add Spending</Text>
        </Pressable>

        <Pressable
          style={styles.topUpBtn}
          accessibilityRole="button"
          accessibilityLabel="Transfer money between accounts"
          onPress={() => {
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            onTopUpPress?.();
          }}
        >
          <Ionicons name="arrow-up-circle-outline" size={18} color="#E2E8F0" />
          <Text style={styles.topUpBtnText}>Top Up</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#0B1320",
    borderRadius: 22,
    padding: 18,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 6,
    marginBottom: 20,
  },
  cardHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  headerTitle: {
    fontSize: 15,
    fontWeight: "900",
    color: "#FFFFFF",
    letterSpacing: -0.3,
  },
  liveBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(16, 185, 129, 0.12)",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    gap: 4,
    borderWidth: 1,
    borderColor: "rgba(16, 185, 129, 0.25)",
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#10B981",
  },
  liveBadgeText: {
    fontSize: 10,
    fontWeight: "800",
    color: "#10B981",
  },
  resetBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(16, 185, 129, 0.2)",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    gap: 4,
    borderWidth: 1,
    borderColor: "#10B981",
  },
  resetBadgeText: {
    fontSize: 10,
    fontWeight: "800",
    color: "#10B981",
  },

  arcOuterWrapper: {
    height: 130,
    alignItems: "center",
    justifyContent: "flex-end",
    position: "relative",
    marginVertical: 4,
  },
  curvedTrackShape: {
    position: "absolute",
    top: 4,
    width: 220,
    height: 220,
    borderRadius: 110,
    borderWidth: 12,
    borderColor: "rgba(255, 255, 255, 0.08)",
    borderBottomColor: "transparent",
    borderLeftColor: "transparent",
    transform: [{ rotate: "135deg" }],
  },
  curvedFillShape: {
    position: "absolute",
    top: -12,
    left: -12,
    width: 220,
    height: 220,
    borderRadius: 110,
    borderWidth: 12,
    borderBottomColor: "transparent",
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
  },

  arcCenterContent: {
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 6,
  },
  cashOutLabel: {
    fontSize: 11,
    fontWeight: "800",
    color: "rgba(255, 255, 255, 0.6)",
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  cashOutPct: {
    fontSize: 34,
    fontWeight: "900",
    letterSpacing: -0.5,
    marginVertical: 1,
  },
  cashOutSub: {
    fontSize: 11.5,
    fontWeight: "700",
    color: "rgba(255, 255, 255, 0.8)",
  },

  statusPillAlert: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(244, 63, 94, 0.15)",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    gap: 4,
    marginTop: 4,
  },
  statusPillAlertText: {
    fontSize: 9.5,
    fontWeight: "800",
    color: "#F43F5E",
  },
  statusPillWarning: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(245, 158, 11, 0.15)",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    gap: 4,
    marginTop: 4,
  },
  statusPillWarningText: {
    fontSize: 9.5,
    fontWeight: "800",
    color: "#F59E0B",
  },
  statusPillHealthy: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(16, 185, 129, 0.15)",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    gap: 4,
    marginTop: 4,
  },
  statusPillHealthyText: {
    fontSize: 9.5,
    fontWeight: "800",
    color: "#10B981",
  },

  scrubberHintBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    marginTop: 4,
    marginBottom: 8,
  },
  scrubberHintText: {
    fontSize: 9.5,
    fontWeight: "700",
    color: "rgba(255, 255, 255, 0.4)",
    letterSpacing: 0.2,
  },

  budgetMetaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "rgba(255, 255, 255, 0.08)",
  },
  budgetMetaLabel: {
    fontSize: 10.5,
    fontWeight: "700",
    color: "rgba(255, 255, 255, 0.5)",
  },
  budgetMetaValue: {
    fontSize: 13,
    fontWeight: "800",
    color: "#FFFFFF",
    marginTop: 2,
  },

  actionsRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 14,
  },
  addSpendingBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#10B981",
    paddingVertical: 12,
    borderRadius: 14,
    gap: 6,
    shadowColor: "#10B981",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 4,
  },
  addSpendingBtnText: {
    fontSize: 13,
    fontWeight: "900",
    color: "#052E16",
    letterSpacing: 0.2,
  },
  topUpBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    paddingVertical: 12,
    borderRadius: 14,
    gap: 6,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.12)",
  },
  topUpBtnText: {
    fontSize: 13,
    fontWeight: "800",
    color: "#E2E8F0",
    letterSpacing: 0.2,
  },
});
