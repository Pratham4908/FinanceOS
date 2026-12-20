import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  PanResponder,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme, ThemeColors } from "@/constants/theme";
import { formatINR } from "@/lib/finance";
import { triggerHaptic } from "@/lib/haptics";
import { getTransactionDisplaySign } from "@/lib/transactionFilters";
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
  const { colors, isLight } = useTheme();
  const s = useMemo(() => createStyles(colors, isLight), [colors, isLight]);
  const translateX = useRef(new Animated.Value(0)).current;
  const [isOpenLeft, setIsOpenLeft] = useState(false);
  const isOpenLeftRef = useRef(false);
  const selectionModeRef = useRef(selectionMode);
  selectionModeRef.current = selectionMode;
  const latestPropsRef = useRef({ transaction, onDuplicate });
  latestPropsRef.current = { transaction, onDuplicate };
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

  const txSign = getTransactionDisplaySign(transaction);
  const isIncome = txSign.kind === "income";
  const isTransfer = txSign.kind === "transfer";
  const canSplit = transaction.type === "expense";
  const actionRevealWidth = canSplit ? 140 : 70;
  const actionRevealWidthRef = useRef(actionRevealWidth);
  actionRevealWidthRef.current = actionRevealWidth;
  const iconName = getMerchantIcon(transaction.merchant, transaction.category);
  const underlayOpacity = useMemo(
    () =>
      selectionMode
        ? 0
        : translateX.interpolate({
            inputRange: [-4, 0, 4],
            outputRange: [1, 0, 1],
            extrapolate: "clamp",
          }),
    [selectionMode, translateX]
  );

  const resetPosition = (callback?: () => void) => {
    Animated.spring(translateX, {
      toValue: 0,
      friction: 8,
      tension: 60,
      useNativeDriver: Platform.OS !== "web",
    }).start(() => {
      setIsOpenLeft(false);
      isOpenLeftRef.current = false;
      hasTriggeredThresholdHaptic.current = false;
      if (callback) callback();
    });
  };

  const snapOpenLeft = () => {
    Animated.spring(translateX, {
      toValue: -actionRevealWidthRef.current,
      friction: 8,
      tension: 60,
      useNativeDriver: Platform.OS !== "web",
    }).start(() => {
      setIsOpenLeft(true);
      isOpenLeftRef.current = true;
      void triggerHaptic("selection");
    });
  };

  useEffect(() => {
    if (!selectionMode) return;
    translateX.stopAnimation();
    translateX.setValue(0);
    setIsOpenLeft(false);
    isOpenLeftRef.current = false;
    hasTriggeredThresholdHaptic.current = false;
  }, [selectionMode, translateX]);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, gestureState) => {
        if (selectionModeRef.current) return false;
        return Math.abs(gestureState.dx) > 12 && Math.abs(gestureState.dy) < 18;
      },
      onPanResponderMove: (_, gestureState) => {
        if (selectionModeRef.current) return;
        let dx = gestureState.dx;
        if (isOpenLeftRef.current) {
          dx = gestureState.dx - actionRevealWidthRef.current;
        }

        // Reveal only the actions that apply to this transaction type.
        const clampedDx = Math.max(-actionRevealWidthRef.current - 40, Math.min(120, dx));
        translateX.setValue(clampedDx);

        // Haptic pulse when crossing right duplicate threshold (> 85px)
        if (clampedDx > 85 && !hasTriggeredThresholdHaptic.current) {
          hasTriggeredThresholdHaptic.current = true;
          void triggerHaptic("medium");
        } else if (clampedDx <= 85 && clampedDx >= -60 && hasTriggeredThresholdHaptic.current) {
          hasTriggeredThresholdHaptic.current = false;
        }
      },
      onPanResponderRelease: (_, gestureState) => {
        if (selectionModeRef.current) return;
        const dx = isOpenLeftRef.current ? gestureState.dx - actionRevealWidthRef.current : gestureState.dx;

        // Swiped far right (> 85px): Trigger DUPLICATE
        if (dx > 85) {
          void triggerHaptic("success");
          resetPosition(() => {
            const { onDuplicate: duplicateFn, transaction: tx } = latestPropsRef.current;
            if (duplicateFn) duplicateFn(tx);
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
      <Animated.View
        style={[s.actionsUnderlay, { opacity: underlayOpacity }]}
        pointerEvents={!selectionMode && isOpenLeft ? "auto" : "none"}
        importantForAccessibility={isOpenLeft ? "yes" : "no-hide-descendants"}
        accessibilityElementsHidden={!isOpenLeft}
      >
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
                void triggerHaptic("light");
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
              void triggerHaptic("warning");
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
      </Animated.View>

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
              void triggerHaptic("light");
              onToggleSelect?.(transaction);
            } else if (isOpenLeft) {
              resetPosition();
            } else if (onPress) {
              onPress(transaction);
            }
          }}
          onLongPress={() => {
            if (!selectionMode) {
              void triggerHaptic("medium");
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
                  ? colors.lightGreen
                  : isTransfer
                  ? colors.lightBlue
                  : colors.surface,
              },
            ]}
          >
            <Ionicons
              name={iconName as any}
              size={19}
              color={isIncome ? colors.green : isTransfer ? colors.primary : colors.text}
            />
          </View>

          {/* Details Column */}
          <View style={s.metaCol}>
            <Text style={s.merchantText} numberOfLines={1}>
              {transaction.merchant || transaction.category || "Transaction"}
            </Text>
            <View style={s.tagsRow}>
              <Text style={s.categoryTag}>
                {transaction.category}
                {transaction.subcategory ? ` (${transaction.subcategory})` : ""}
              </Text>
              <Text style={s.dotSeparator}>•</Text>
              <Text style={s.methodTag}>{transaction.paymentMethod || "UPI"}</Text>
              <Text style={s.dotSeparator}>•</Text>
              <Text
                style={[
                  s.methodTag,
                  {
                    color:
                      transaction.source === "voice"
                        ? "#8B5CF6"
                        : transaction.source === "sync"
                          ? colors.primary
                          : transaction.source === "recurring"
                            ? colors.gold
                            : colors.secondary,
                    fontWeight: "700",
                  },
                ]}
              >
                {transaction.source === "voice"
                  ? "Voice"
                  : transaction.source === "sync"
                    ? "SMS"
                    : transaction.source === "recurring"
                      ? "Recurring"
                      : "Manual"}
              </Text>
              {transaction.receiptUri && (
                <>
                  <Text style={s.dotSeparator}>•</Text>
                  <Ionicons name="receipt" size={12} color={colors.green} />
                </>
              )}
              {transaction.tags?.some((tag) => tag === "reconciled_voice_sms") && (
                <>
                  <Text style={s.dotSeparator}>•</Text>
                  <Ionicons name="checkmark-done" size={12} color={colors.green} />
                </>
              )}
            </View>
          </View>

          {/* Amount Badge */}
          <View style={s.amountCol}>
            <Text
              style={[
                s.amountText,
                {
                  color: isIncome
                    ? colors.green
                    : isTransfer
                    ? colors.primary
                    : colors.text,
                },
              ]}
              numberOfLines={1}
            >
              {txSign.prefix}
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

const createStyles = (colors: ThemeColors, isLight: boolean) => StyleSheet.create({
  container: {
    position: "relative",
    marginBottom: 8,
  },
  actionsUnderlay: {
    position: "absolute",
    top: 2,
    bottom: 2,
    left: 2,
    right: 2,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderRadius: 15,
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
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardForegroundSelected: {
    backgroundColor: isLight ? "rgba(16, 185, 129, 0.1)" : "rgba(16, 185, 129, 0.08)",
    borderColor: "rgba(16, 185, 129, 0.55)",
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
    color: colors.text,
    marginBottom: 4,
  },
  tagsRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  categoryTag: {
    fontSize: 11,
    fontWeight: "600",
    color: colors.secondary,
  },
  dotSeparator: {
    fontSize: 10,
    color: colors.muted,
    marginHorizontal: 5,
  },
  methodTag: {
    fontSize: 11,
    fontWeight: "600",
    color: colors.muted,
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
    color: colors.muted,
    marginTop: 3,
  },
});
