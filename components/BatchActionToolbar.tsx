import React, { useEffect, useMemo, useRef } from "react";
import {
  Animated,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { ThemeColors, useTheme } from "@/constants/theme";
import { formatINR } from "@/lib/finance";
import { triggerHaptic } from "@/lib/haptics";
import { useFinanceStore } from "@/lib/store";

export interface BatchActionToolbarProps {
  selectedCount: number;
  totalAmount: number;
  isAllSelected?: boolean;
  onToggleSelectAll?: () => void;
  onBulkCategorize: () => void;
  onBulkDuplicate: () => void;
  onBulkExport: () => void;
  onBulkDelete: () => void;
  onCancel: () => void;
}

export function BatchActionToolbar({
  selectedCount,
  totalAmount,
  isAllSelected = false,
  onToggleSelectAll,
  onBulkCategorize,
  onBulkDuplicate,
  onBulkExport,
  onBulkDelete,
  onCancel,
}: BatchActionToolbarProps) {
  const { colors, isLight } = useTheme();
  const hideBalances = useFinanceStore((s) => s.hideBalances);
  const styles = useMemo(() => createStyles(colors, isLight), [colors, isLight]);
  const slideAnim = useRef(new Animated.Value(100)).current;

  useEffect(() => {
    Animated.spring(slideAnim, {
      toValue: 0,
      friction: 8,
      tension: 50,
      useNativeDriver: Platform.OS !== "web",
    }).start();
  }, [slideAnim]);

  const handleAction = (callback: () => void, feedback: "light" | "medium" = "light") => {
    void triggerHaptic(feedback);
    callback();
  };

  return (
    <Animated.View
      style={[
        styles.container,
        {
          transform: [{ translateY: slideAnim }],
        },
      ]}
    >
      {/* Top Meta Header: Count & Selected Total */}
      <View style={styles.metaRow}>
        <View style={styles.countBadge}>
          <Ionicons name="checkbox-outline" size={14} color={colors.green} />
          <Text style={styles.countText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
            {selectedCount > 0 ? `${selectedCount} selected • ${hideBalances ? "••••••" : formatINR(totalAmount)}` : "Select transactions"}
          </Text>
        </View>

        <View style={styles.metaActions}>
          {onToggleSelectAll && (
            <Pressable
              style={styles.pillBtn}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel={isAllSelected ? "Deselect all transactions" : "Select all transactions"}
              onPress={() => handleAction(onToggleSelectAll)}
            >
              <Text style={styles.pillBtnText}>
                {isAllSelected ? "Deselect All" : "Select All"}
              </Text>
            </Pressable>
          )}

          <Pressable
            style={styles.closeBtn}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel="Cancel selection mode"
            onPress={() => handleAction(onCancel)}
          >
            <Ionicons name="close" size={16} color={colors.secondary} />
          </Pressable>
        </View>
      </View>

      {selectedCount === 0 ? (
        <Text style={styles.selectionHint}>Tap transactions to add them to your selection.</Text>
      ) : (
      /* Main Action Buttons Grid */
      <View style={styles.actionsRow}>
        {/* Categorize */}
        <Pressable
          style={styles.actionBtn}
          accessibilityRole="button"
          accessibilityLabel="Bulk re-categorize selected transactions"
          onPress={() => handleAction(onBulkCategorize)}
        >
          <View style={[styles.actionIconBox, { backgroundColor: colors.lightGreen }]}>
            <Ionicons name="pricetag-outline" size={18} color={colors.green} />
          </View>
          <Text style={styles.actionLabel}>Category</Text>
        </Pressable>

        {/* Duplicate */}
        <Pressable
          style={styles.actionBtn}
          accessibilityRole="button"
          accessibilityLabel="Bulk duplicate selected transactions"
          onPress={() => handleAction(onBulkDuplicate)}
        >
          <View style={[styles.actionIconBox, { backgroundColor: colors.lightBlue }]}>
            <Ionicons name="copy-outline" size={18} color={colors.primary} />
          </View>
          <Text style={styles.actionLabel}>Duplicate</Text>
        </Pressable>

        {/* Export */}
        <Pressable
          style={styles.actionBtn}
          accessibilityRole="button"
          accessibilityLabel="Bulk export selected transactions to CSV"
          onPress={() => handleAction(onBulkExport)}
        >
          <View style={[styles.actionIconBox, { backgroundColor: colors.lightGold }]}>
            <Ionicons name="share-outline" size={18} color={colors.gold} />
          </View>
          <Text style={styles.actionLabel}>Export</Text>
        </Pressable>

        {/* Delete */}
        <Pressable
          style={styles.actionBtn}
          accessibilityRole="button"
          accessibilityLabel="Bulk delete selected transactions"
          onPress={() => handleAction(onBulkDelete, "medium")}
        >
          <View style={[styles.actionIconBox, { backgroundColor: colors.lightRed }]}>
            <Ionicons name="trash-outline" size={18} color={colors.red} />
          </View>
          <Text style={[styles.actionLabel, { color: colors.red }]}>Delete</Text>
        </Pressable>
      </View>
      )}
    </Animated.View>
  );
}

const createStyles = (colors: ThemeColors, isLight: boolean) => StyleSheet.create({
  container: {
    position: "absolute",
    bottom: 24,
    left: 16,
    right: 16,
    backgroundColor: colors.cardElevated,
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 14,
    borderWidth: 1.5,
    borderColor: isLight ? "rgba(5, 150, 105, 0.35)" : "rgba(52, 211, 153, 0.35)",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: isLight ? 0.14 : 0.5,
    shadowRadius: 18,
    elevation: 12,
    zIndex: 999,
  },
  metaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  countBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flex: 1,
    minWidth: 0,
  },
  countText: {
    fontSize: 12.5,
    fontWeight: "800",
    color: colors.text,
    letterSpacing: 0.2,
    flexShrink: 1,
  },
  metaActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  pillBtn: {
    backgroundColor: colors.surface,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  pillBtnText: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.text,
  },
  closeBtn: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  actionsRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
  },
  selectionHint: {
    color: colors.secondary,
    fontSize: 12,
    paddingVertical: 4,
  },
  actionBtn: {
    alignItems: "center",
    paddingHorizontal: 8,
  },
  actionIconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  actionLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.text,
  },
});
