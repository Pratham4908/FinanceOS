import React, { useRef, useState } from "react";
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
import { formatINR } from "@/lib/finance";
import { Transaction } from "@/lib/types";

export interface SwipeableTransactionItemProps {
  transaction: Transaction;
  onPress?: (tx: Transaction) => void;
  onDuplicate?: (tx: Transaction) => void;
  onSplit?: (tx: Transaction) => void;
  onDelete?: (tx: Transaction) => void;
  hideBalances?: boolean;
  // Multi-select batch actions (Feature 12)
  selectionMode?: boolean;
  isSelected?: boolean;
  onLongPress?: (tx: Transaction) => void;
  onToggleSelect?: (tx: Transaction) => void;
}

export function SwipeableTransactionItem({
  transaction,
  onPress,
  onDuplicate,
  onSplit,
  onDelete,
  hideBalances = false,
  selectionMode = false,
  isSelected = false,
  onLongPress,
  onToggleSelect,
}: SwipeableTransactionItemProps) {
  const translateX = useRef(new Animated.Value(0)).current;
  const [isOpenLeft, setIsOpenLeft] = useState(false);
  const hasTriggeredThresholdHaptic = useRef(false);

  const getMerchantIcon = (merchant?: string, cat?: string) => {
    const m = (merchant || "").toLowerCase();
    if (m.includes("swiggy") || m.includes("zomato") || cat === "Food") return "restaurant-outline";
    if (m.includes("amazon") || m.includes("flipkart") || cat === "Shopping") return "bag-handle-outline";
    if (m.includes("uber") || m.includes("ola") || cat === "Transport") return "car-outline";
    if (m.includes("salary") || cat === "Salary") return "cash-outline";
    if (m.includes("netflix") || m.includes("spotify")) return "play-circle-outline";
    if (m.includes("electricity") || m.includes("power") || cat === "Bills") return "flash-outline";
    if (cat === "Investments" || m.includes("sip")) return "trending-up-outline";
    return "receipt-outline";
  };

  const isIncome = transaction.type === "income";
  const isTransfer = transaction.type === "transfer";
  const canSplit = transaction.type === "expense";
  const actionRevealWidth = canSplit ? 140 : 70;
  const iconName = getMerchantIcon(transaction.merchant, transaction.category);

  const resetPosition = (callback?: () => void) => {
    Animated.spring(translateX, {
      toValue: 0,
      friction: 8,
      tension: 60,
      useNativeDriver: Platform.OS !== "web",
    }).start(() => {
      setIsOpenLeft(false);
      hasTriggeredThresholdHaptic.current = false;
      if (callback) callback();
    });
  };

  const snapOpenLeft = () => {
    Animated.spring(translateX, {
      toValue: -actionRevealWidth,
      friction: 8,
      tension: 60,
      useNativeDriver: Platform.OS !== "web",
    }).start(() => {
      setIsOpenLeft(true);
      void Haptics.selectionAsync();
    });
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, gestureState) => {
        if (selectionMode) return false;
        return Math.abs(gestureState.dx) > 12 && Math.abs(gestureState.dy) < 18;
      },
      onPanResponderMove: (_, gestureState) => {
        if (selectionMode) return;
        let dx = gestureState.dx;
        if (isOpenLeft) {
          dx = gestureState.dx - actionRevealWidth;
        }

        // Reveal only the actions that apply to this transaction type.
        const clampedDx = Math.max(-actionRevealWidth - 40, Math.min(120, dx));
        translateX.setValue(clampedDx);

        // Haptic pulse when crossing right duplicate threshold (> 85px)
        if (clampedDx > 85 && !hasTriggeredThresholdHaptic.current) {
          hasTriggeredThresholdHaptic.current = true;
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        } else if (clampedDx <= 85 && clampedDx >= -60 && hasTriggeredThresholdHaptic.current) {
          hasTriggeredThresholdHaptic.current = false;
        }
      },
      onPanResponderRelease: (_, gestureState) => {
        if (selectionMode) return;
        const dx = isOpenLeft ? gestureState.dx - actionRevealWidth : gestureState.dx;

        // Swiped far right (> 85px): Trigger DUPLICATE
        if (dx > 85) {
          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          resetPosition(() => {
            if (onDuplicate) onDuplicate(transaction);
          });
          return;
        }

        // Swiped left beyond -65px: reveal the available transaction actions.
        if (dx < -65) {
          snapOpenLeft();
          return;
        }

        // Otherwise reset back to center
        resetPosition();
      },
    })
  ).current;

  return (
    <View style={s.container}>
      {/* BACKGROUND ACTIONS (Revealed on Swipe) */}
      <View style={s.actionsUnderlay} pointerEvents={selectionMode ? "none" : "auto"}>
        {/* Left Action: DUPLICATE (Revealed on Swipe Right) */}
        <View style={s.leftDuplicateAction}>
          <Ionicons name="copy" size={20} color="#FFFFFF" />
          <Text style={s.actionText}>Duplicate</Text>
        </View>

        {/* Right Actions: split expenses; allow deleting any transaction. */}
        <View style={[s.rightActionsContainer, { width: actionRevealWidth }]}>
          {canSplit && (
            <Pressable
              style={s.splitActionBtn}
              onPress={() => {
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                resetPosition(() => onSplit?.(transaction));
              }}
              accessibilityRole="button"
              accessibilityLabel="Split expense"
            >
              <Ionicons name="git-branch-outline" size={18} color="#FFFFFF" />
              <Text style={s.actionText}>Split</Text>
            </Pressable>
          )}

          <Pressable
            style={s.deleteActionBtn}
            onPress={() => {
              void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
              resetPosition(() => {
                if (onDelete) onDelete(transaction);
              });
            }}
            accessibilityRole="button"
            accessibilityLabel="Delete transaction"
          >
            <Ionicons name="trash-outline" size={18} color="#FFFFFF" />
            <Text style={s.actionText}>Delete</Text>
          </Pressable>
        </View>
      </View>

      {/* FOREGROUND CARD */}
      <Animated.View
        style={[
          s.cardForeground,
          isSelected && s.cardForegroundSelected,
          {
            transform: [{ translateX: selectionMode ? 0 : translateX }],
          },
        ]}
        {...panResponder.panHandlers}
      >
        <Pressable
          style={s.cardPressable}
          onPress={() => {
            if (selectionMode) {
              void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              onToggleSelect?.(transaction);
            } else if (isOpenLeft) {
              resetPosition();
            } else if (onPress) {
              onPress(transaction);
            }
          }}
          onLongPress={() => {
            if (!selectionMode) {
              void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              onLongPress?.(transaction);
            }
          }}
          delayLongPress={300}
        >
          {/* Selection Checkbox Ring (Multi-Select Mode) */}
          {selectionMode && (
            <View style={s.selectionBox}>
              <Ionicons
                name={isSelected ? "checkmark-circle" : "ellipse-outline"}
                size={22}
                color={isSelected ? "#10B981" : "#64748B"}
              />
            </View>
          )}

          {/* Merchant / Category Icon */}
          <View
            style={[
              s.iconBox,
              {
                backgroundColor: isIncome
                  ? "rgba(16, 185, 129, 0.14)"
                  : isTransfer
                  ? "rgba(56, 189, 248, 0.14)"
                  : "rgba(255, 255, 255, 0.06)",
              },
            ]}
          >
            <Ionicons
              name={iconName as any}
              size={19}
              color={isIncome ? "#34D399" : isTransfer ? "#38BDF8" : "#F8FAFC"}
            />
          </View>

          {/* Details Column */}
          <View style={s.metaCol}>
            <Text style={s.merchantText} numberOfLines={1}>
              {transaction.merchant || transaction.category || "Transaction"}
            </Text>
            <View style={s.tagsRow}>
              <Text style={s.categoryTag}>{transaction.category}</Text>
              <Text style={s.dotSeparator}>•</Text>
              <Text style={s.methodTag}>{transaction.paymentMethod || "UPI"}</Text>
              {transaction.receiptUri && (
                <>
                  <Text style={s.dotSeparator}>•</Text>
                  <Ionicons name="receipt" size={12} color="#10B981" />
                </>
              )}
              {transaction.tags && transaction.tags.length > 0 && (
                <>
                  <Text style={s.dotSeparator}>•</Text>
                  <Text style={[s.methodTag, { color: "#38BDF8" }]}>{transaction.tags[0]}</Text>
                </>
              )}
            </View>
          </View>

          {/* Amount Badge */}
          <View style={s.amountCol}>
            <Text
              style={[
                s.amountText,
                { color: isIncome ? "#34D399" : "#F8FAFC" },
              ]}
              numberOfLines={1}
            >
              {isIncome ? "+" : "-"}
              {hideBalances ? "••••" : formatINR(transaction.amount)}
            </Text>
            <Text style={s.timeText}>
              {new Date(transaction.date).toLocaleTimeString("en-IN", {
                hour: "2-digit",
                minute: "2-digit",
                hour12: true,
              })}
            </Text>
          </View>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const s = StyleSheet.create({
  container: {
    position: "relative",
    marginBottom: 8,
  },
  actionsUnderlay: {
    ...StyleSheet.absoluteFillObject,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderRadius: 16,
    overflow: "hidden",
  },
  leftDuplicateAction: {
    width: 140,
    height: "100%",
    backgroundColor: "#10B981",
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: 20,
    gap: 8,
  },
  rightActionsContainer: {
    flexDirection: "row",
    height: "100%",
    width: 140,
    justifyContent: "flex-end",
  },
  splitActionBtn: {
    width: 70,
    height: "100%",
    backgroundColor: "#6366F1",
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
  deleteActionBtn: {
    width: 70,
    height: "100%",
    backgroundColor: "#EF4444",
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
  actionText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
  },
  cardForeground: {
    backgroundColor: "#0B0F19",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
  },
  cardForegroundSelected: {
    backgroundColor: "rgba(16, 185, 129, 0.08)",
    borderColor: "rgba(52, 211, 153, 0.5)",
  },
  cardPressable: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  selectionBox: {
    marginRight: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  iconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  metaCol: {
    flex: 1,
  },
  merchantText: {
    fontSize: 15,
    fontWeight: "700",
    color: "#F8FAFC",
    marginBottom: 4,
  },
  tagsRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  categoryTag: {
    fontSize: 11,
    fontWeight: "600",
    color: "#94A3B8",
  },
  dotSeparator: {
    fontSize: 10,
    color: "#64748B",
    marginHorizontal: 5,
  },
  methodTag: {
    fontSize: 11,
    fontWeight: "600",
    color: "#64748B",
  },
  amountCol: {
    alignItems: "flex-end",
  },
  amountText: {
    fontSize: 15,
    fontWeight: "800",
    letterSpacing: -0.2,
  },
  timeText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#64748B",
    marginTop: 3,
  },
});
