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
}

export function SwipeableTransactionItem({
  transaction,
  onPress,
  onDuplicate,
  onSplit,
  onDelete,
  hideBalances = false,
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
      toValue: -140,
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
        return Math.abs(gestureState.dx) > 12 && Math.abs(gestureState.dy) < 18;
      },
      onPanResponderMove: (_, gestureState) => {
        let dx = gestureState.dx;
        if (isOpenLeft) {
          dx = gestureState.dx - 140;
        }

        // Clamp drag range: max +120px right, max -180px left
        const clampedDx = Math.max(-180, Math.min(120, dx));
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
        const finalDx = gestureState.dx;

        // Swipe right: trigger duplicate
        if (finalDx > 85) {
          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          resetPosition(() => {
            if (onDuplicate) onDuplicate(transaction);
          });
          return;
        }

        // Swipe left: snap open action tray
        if (finalDx < -60 || (isOpenLeft && finalDx < 40)) {
          snapOpenLeft();
          return;
        }

        // Otherwise reset
        resetPosition();
      },
      onPanResponderTerminate: () => {
        resetPosition();
      },
    })
  ).current;

  return (
    <View style={s.container}>
      {/* BACKGROUND ACTIONS */}
      <View style={s.actionsBackdrop}>
        {/* Left Side: Duplicate Action (Revealed on Swipe Right) */}
        <View style={s.duplicateActionBg}>
          <Ionicons name="copy-outline" size={20} color="#FFFFFF" />
          <Text style={s.actionText}>Duplicate</Text>
        </View>

        {/* Right Side: Split and Delete Actions (Revealed on Swipe Left) */}
        <View style={s.rightActionsContainer}>
          <Pressable
            style={s.splitActionBtn}
            onPress={() => {
              void Haptics.selectionAsync();
              resetPosition(() => {
                if (onSplit) onSplit(transaction);
              });
            }}
          >
            <Ionicons name="git-branch-outline" size={18} color="#FFFFFF" />
            <Text style={s.actionText}>Split</Text>
          </Pressable>

          <Pressable
            style={s.deleteActionBtn}
            onPress={() => {
              void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
              resetPosition(() => {
                if (onDelete) onDelete(transaction);
              });
            }}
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
          {
            transform: [{ translateX }],
          },
        ]}
        {...panResponder.panHandlers}
      >
        <Pressable
          style={s.cardPressable}
          onPress={() => {
            if (isOpenLeft) {
              resetPosition();
            } else if (onPress) {
              onPress(transaction);
            }
          }}
        >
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
    borderRadius: 16,
    overflow: "hidden",
  },
  actionsBackdrop: {
    ...StyleSheet.absoluteFillObject,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderRadius: 16,
    overflow: "hidden",
  },
  duplicateActionBg: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#059669",
    height: "100%",
    paddingLeft: 20,
    gap: 8,
  },
  rightActionsContainer: {
    flexDirection: "row",
    height: "100%",
    width: 140,
  },
  splitActionBtn: {
    flex: 1,
    backgroundColor: "#0284C7",
    justifyContent: "center",
    alignItems: "center",
    height: "100%",
    gap: 2,
  },
  deleteActionBtn: {
    flex: 1,
    backgroundColor: "#E11D48",
    justifyContent: "center",
    alignItems: "center",
    height: "100%",
    gap: 2,
  },
  actionText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "800",
  },
  cardForeground: {
    backgroundColor: "#0F172A",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
  },
  cardPressable: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  metaCol: {
    flex: 1,
    marginLeft: 12,
    marginRight: 8,
  },
  merchantText: {
    fontSize: 14.5,
    fontWeight: "700",
    color: "#FFFFFF",
    letterSpacing: -0.2,
  },
  tagsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 3,
  },
  categoryTag: {
    fontSize: 11,
    color: "#94A3B8",
    fontWeight: "600",
  },
  dotSeparator: {
    fontSize: 10,
    color: "#64748B",
  },
  methodTag: {
    fontSize: 11,
    color: "#64748B",
    fontWeight: "600",
  },
  amountCol: {
    alignItems: "flex-end",
  },
  amountText: {
    fontSize: 15,
    fontWeight: "900",
    letterSpacing: -0.3,
  },
  timeText: {
    fontSize: 10,
    color: "#64748B",
    fontWeight: "600",
    marginTop: 2,
  },
});
