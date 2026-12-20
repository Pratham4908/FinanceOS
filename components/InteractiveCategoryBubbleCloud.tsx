import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  Easing,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { ThemeColors, useTheme } from "@/constants/theme";
import { formatINR, isExpenseCashflowTransaction } from "@/lib/finance";
import { triggerHaptic } from "@/lib/haptics";
import { Transaction } from "@/lib/types";

export interface CategoryBubbleData {
  id: string;
  name: string;
  amount: number;
  pct: number;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  borderColor: string;
  bgColor: string;
  transactions: Transaction[];
}

export interface InteractiveCategoryBubbleCloudProps {
  transactions: Transaction[];
  hideBalances?: boolean;
  onAddTransactionCategory?: (category: string) => void;
}

const CATEGORY_STYLES: Record<
  string,
  {
    icon: keyof typeof Ionicons.glyphMap;
    color: string;
    borderColor: string;
    bgColor: string;
  }
> = {
  Food: {
    icon: "restaurant",
    color: "#10B981",
    borderColor: "#34D399",
    bgColor: "rgba(16, 185, 129, 0.14)",
  },
  "Food & Dining": {
    icon: "restaurant",
    color: "#10B981",
    borderColor: "#34D399",
    bgColor: "rgba(16, 185, 129, 0.14)",
  },
  Shopping: {
    icon: "bag-handle",
    color: "#A855F7",
    borderColor: "#C084FC",
    bgColor: "rgba(168, 85, 247, 0.14)",
  },
  Rent: {
    icon: "home",
    color: "#F59E0B",
    borderColor: "#FBBF24",
    bgColor: "rgba(245, 158, 11, 0.14)",
  },
  "Rent & Housing": {
    icon: "home",
    color: "#F59E0B",
    borderColor: "#FBBF24",
    bgColor: "rgba(245, 158, 11, 0.14)",
  },
  Transport: {
    icon: "car",
    color: "#06B6D4",
    borderColor: "#38BDF8",
    bgColor: "rgba(6, 182, 212, 0.14)",
  },
  "Travel & Transport": {
    icon: "car",
    color: "#06B6D4",
    borderColor: "#38BDF8",
    bgColor: "rgba(6, 182, 212, 0.14)",
  },
  Bills: {
    icon: "flash",
    color: "#6366F1",
    borderColor: "#818CF8",
    bgColor: "rgba(99, 102, 241, 0.14)",
  },
  "Bills & Utilities": {
    icon: "flash",
    color: "#6366F1",
    borderColor: "#818CF8",
    bgColor: "rgba(99, 102, 241, 0.14)",
  },
  Entertainment: {
    icon: "film",
    color: "#EC4899",
    borderColor: "#F472B6",
    bgColor: "rgba(236, 72, 153, 0.14)",
  },
  Subscriptions: {
    icon: "play-circle",
    color: "#F43F5E",
    borderColor: "#FB7185",
    bgColor: "rgba(244, 63, 94, 0.14)",
  },
  Healthcare: {
    icon: "medkit",
    color: "#14B8A6",
    borderColor: "#2DD4BF",
    bgColor: "rgba(20, 184, 166, 0.14)",
  },
  Investments: {
    icon: "trending-up",
    color: "#10B981",
    borderColor: "#34D399",
    bgColor: "rgba(16, 185, 129, 0.18)",
  },
  Other: {
    icon: "receipt",
    color: "#94A3B8",
    borderColor: "#CBD5E1",
    bgColor: "rgba(148, 163, 184, 0.12)",
  },
};

export function InteractiveCategoryBubbleCloud({
  transactions,
  hideBalances = false,
  onAddTransactionCategory,
}: InteractiveCategoryBubbleCloudProps) {
  const { colors, isLight } = useTheme();
  const s = useMemo(() => createStyles(colors, isLight), [colors, isLight]);
  const [selectedBubble, setSelectedBubble] = useState<CategoryBubbleData | null>(null);
  const [viewMode, setViewMode] = useState<"cloud" | "list">("cloud");

  // Floating gentle micro-animations
  const floatAnim1 = useRef(new Animated.Value(0)).current;
  const floatAnim2 = useRef(new Animated.Value(0)).current;
  const floatAnim3 = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const createDrift = (anim: Animated.Value, duration: number) => {
      return Animated.loop(
        Animated.sequence([
          Animated.timing(anim, {
            toValue: -5,
            duration: duration,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: Platform.OS !== "web",
          }),
          Animated.timing(anim, {
            toValue: 5,
            duration: duration,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: Platform.OS !== "web",
          }),
          Animated.timing(anim, {
            toValue: 0,
            duration: duration,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: Platform.OS !== "web",
          }),
        ])
      );
    };

    const d1 = createDrift(floatAnim1, 2800);
    const d2 = createDrift(floatAnim2, 3400);
    const d3 = createDrift(floatAnim3, 4000);

    d1.start();
    d2.start();
    d3.start();

    return () => {
      d1.stop();
      d2.stop();
      d3.stop();
    };
  }, [floatAnim1, floatAnim2, floatAnim3]);

  // Aggregate category metrics
  const categoryData = useMemo(() => {
    const expenseTx = transactions.filter((t) => isExpenseCashflowTransaction(t));
    const catMap = new Map<string, { amount: number; txs: Transaction[] }>();

    let totalExpense = 0;
    for (const t of expenseTx) {
      const cat = t.category || "Other";
      const cur = catMap.get(cat) || { amount: 0, txs: [] };
      cur.amount += t.amount;
      cur.txs.push(t);
      catMap.set(cat, cur);
      totalExpense += t.amount;
    }

    if (totalExpense === 0) totalExpense = 1;

    return Array.from(catMap.entries())
      .map(([name, data], idx) => {
        const style = CATEGORY_STYLES[name] || CATEGORY_STYLES.Other;
        return {
          id: `cat-${idx}`,
          name,
          amount: data.amount,
          pct: Math.max(1, Math.round((data.amount / totalExpense) * 100)),
          icon: style.icon,
          color: style.color,
          borderColor: style.borderColor,
          bgColor: style.bgColor,
          transactions: data.txs.sort((a, b) => +new Date(b.date) - +new Date(a.date)),
        };
      })
      .sort((a, b) => b.amount - a.amount);
  }, [transactions]);

  const maxAmount = useMemo(() => {
    const max = Math.max(...categoryData.map((c) => c.amount));
    return max > 0 ? max : 1;
  }, [categoryData]);

  // Sizing formula: minimum 86px, maximum 136px
  const getBubbleSize = (amount: number) => {
    const ratio = Math.sqrt(amount / maxAmount);
    return Math.round(86 + ratio * 50);
  };

  const getFloatingAnim = (index: number) => {
    if (index % 3 === 0) return floatAnim1;
    if (index % 3 === 1) return floatAnim2;
    return floatAnim3;
  };

  const handleBubblePress = (bubble: CategoryBubbleData) => {
    void triggerHaptic("medium");
    setSelectedBubble(bubble);
  };

  return (
    <View style={s.card}>
      {/* Header & View Mode Switcher */}
      <View style={s.headerRow}>
        <View style={{ flex: 1, minWidth: 0, marginRight: 10 }}>
          <View style={s.titleRow}>
            <Ionicons name="planet-outline" size={16} color={colors.green} />
            <Text style={s.title}>Category Bubble Cloud</Text>
          </View>
          <Text style={s.subtitle}>
            Sized by spending velocity. Tap any bubble to drill down.
          </Text>
        </View>

        <View style={s.modeToggle}>
          <Pressable
            style={[s.modeBtn, viewMode === "cloud" && s.modeBtnActive]}
            onPress={() => {
              void triggerHaptic("selection");
              setViewMode("cloud");
            }}
          >
            <Ionicons
              name="radio-button-on"
              size={13}
              color={viewMode === "cloud" ? colors.onPrimary : colors.secondary}
            />
          </Pressable>
          <Pressable
            style={[s.modeBtn, viewMode === "list" && s.modeBtnActive]}
            onPress={() => {
              void triggerHaptic("selection");
              setViewMode("list");
            }}
          >
            <Ionicons
              name="list"
              size={13}
              color={viewMode === "list" ? colors.onPrimary : colors.secondary}
            />
          </Pressable>
        </View>
      </View>

      {/* CLOUD VIEW: Organic Floating Physics Bubble Cloud */}
      {viewMode === "cloud" ? (
        <View style={s.cloudContainer}>
          <View style={s.bubblesCluster}>
            {categoryData.length === 0 ? <Text style={s.emptyTxText}>No expense records to show yet.</Text> : categoryData.slice(0, 8).map((cat, idx) => {
              const size = getBubbleSize(cat.amount);
              const driftAnim = getFloatingAnim(idx);

              return (
                <Animated.View
                  key={cat.id}
                  style={[
                    s.bubbleWrapper,
                    {
                      transform: [{ translateY: driftAnim }],
                    },
                  ]}
                >
                  <Pressable
                    style={({ pressed }) => [
                      s.bubbleCircle,
                      {
                        width: size,
                        height: size,
                        borderRadius: size / 2,
                        backgroundColor: cat.bgColor,
                        borderColor: cat.borderColor,
                      },
                      pressed && s.bubblePressed,
                    ]}
                    onPress={() => handleBubblePress(cat)}
                  >
                    <View
                      style={[
                        s.bubbleIconCircle,
                        { backgroundColor: cat.color + "25" },
                      ]}
                    >
                      <Ionicons name={cat.icon} size={size > 110 ? 20 : 16} color={cat.color} />
                    </View>
                    <Text
                      style={[
                        s.bubbleName,
                        size > 115 && { fontSize: 11 },
                      ]}
                      numberOfLines={1}
                    >
                      {cat.name}
                    </Text>
                    <Text
                      style={[
                        s.bubbleAmount,
                        size > 115 && { fontSize: 13 },
                      ]}
                      numberOfLines={1}
                    >
                      {hideBalances ? "••••" : formatINR(cat.amount)}
                    </Text>
                    <View style={s.bubblePctBadge}>
                      <Text style={[s.bubblePctText, { color: cat.color }]}>
                        {cat.pct}%
                      </Text>
                    </View>
                  </Pressable>
                </Animated.View>
              );
            })}
          </View>

          {/* Hint */}
          <View style={s.cloudFooter}>
            <Ionicons name="finger-print" size={12} color={colors.green} />
            <Text style={s.cloudFooterText}>
              Tap bubble to inspect itemized transactions & velocity
              {categoryData.length > 8 ? ` · Top 8 shown (${categoryData.length - 8} more in List)` : ""}
            </Text>
          </View>
        </View>
      ) : (
        /* LIST VIEW: Ranked Breakdown */
        <View style={s.listContainer}>
          {categoryData.length === 0 ? <Text style={s.emptyTxText}>No expense records to show yet.</Text> : categoryData.map((cat) => (
            <Pressable
              key={cat.id}
              style={s.listItem}
              onPress={() => handleBubblePress(cat)}
            >
              <View style={[s.listIconBox, { backgroundColor: cat.bgColor }]}>
                <Ionicons name={cat.icon} size={18} color={cat.color} />
              </View>

              <View style={{ flex: 1, marginLeft: 12 }}>
                <View style={s.listHeaderRow}>
                  <Text style={s.listName}>{cat.name}</Text>
                  <Text style={s.listAmount}>
                    {hideBalances ? "••••••" : formatINR(cat.amount)}
                  </Text>
                </View>

                {/* Bar Track */}
                <View style={s.listTrack}>
                  <View
                    style={[
                      s.listFill,
                      {
                        width: `${Math.min(100, Math.max(5, cat.pct))}%`,
                        backgroundColor: cat.color,
                      },
                    ]}
                  />
                </View>
              </View>

              <Text style={[s.listPct, { color: cat.color }]}>{cat.pct}%</Text>
            </Pressable>
          ))}
        </View>
      )}

      {/* DRILLDOWN TRANSACTIONS DRAWER MODAL */}
      <Modal
        visible={!!selectedBubble}
        animationType="slide"
        transparent
        onRequestClose={() => setSelectedBubble(null)}
      >
        <View style={s.modalOverlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setSelectedBubble(null)}
          />

          <View style={s.modalSheet}>
            <View style={s.sheetHandle} />

            {selectedBubble && (
              <>
                {/* Modal Category Header */}
                <View style={s.modalHeader}>
                  <View
                    style={[
                      s.modalCategoryIcon,
                      { backgroundColor: selectedBubble.bgColor },
                    ]}
                  >
                    <Ionicons
                      name={selectedBubble.icon}
                      size={28}
                      color={selectedBubble.color}
                    />
                  </View>

                  <View style={{ flex: 1, marginLeft: 14 }}>
                    <Text style={s.modalTitle}>{selectedBubble.name}</Text>
                    <Text style={s.modalSubtitle}>
                      {selectedBubble.pct}% of total monthly expenditure
                    </Text>
                  </View>

                  <Pressable
                    style={s.modalCloseBtn}
                    onPress={() => setSelectedBubble(null)}
                  >
                    <Ionicons name="close" size={20} color={colors.secondary} />
                  </Pressable>
                </View>

                {/* Metrics Stats Ribbon */}
                <View style={s.statsRibbon}>
                  <View style={s.statBox}>
                    <Text style={s.statLabel}>Total Spent</Text>
                    <Text style={[s.statVal, { color: selectedBubble.color }]}>
                      {hideBalances ? "••••••" : formatINR(selectedBubble.amount)}
                    </Text>
                  </View>

                  <View style={s.statDivider} />

                  <View style={s.statBox}>
                    <Text style={s.statLabel}>Transactions</Text>
                    <Text style={s.statVal}>
                      {selectedBubble.transactions.length > 0
                        ? selectedBubble.transactions.length
                        : "Active"}
                    </Text>
                  </View>

                  <View style={s.statDivider} />

                  <View style={s.statBox}>
                    <Text style={s.statLabel}>Avg / Txn</Text>
                    <Text style={s.statVal}>
                      {hideBalances
                        ? "••••••"
                        : selectedBubble.transactions.length > 0
                        ? formatINR(
                            Math.round(
                              selectedBubble.amount / selectedBubble.transactions.length
                            )
                          )
                        : formatINR(selectedBubble.amount)}
                    </Text>
                  </View>
                </View>

                {/* Itemized Transactions List */}
                <Text style={s.subHeaderTitle}>Recent Transactions</Text>
                <ScrollView style={s.txScroll}>
                  {selectedBubble.transactions.length === 0 ? (
                    <View style={s.emptyTxBox}>
                      <Ionicons
                        name="receipt-outline"
                        size={28}
                        color={colors.muted}
                      />
                      <Text style={s.emptyTxText}>
                        Default budget allocation for {selectedBubble.name}
                      </Text>
                    </View>
                  ) : (
                    selectedBubble.transactions.map((tx) => (
                      <View key={tx.id} style={s.txRow}>
                        <View style={{ flex: 1 }}>
                          <Text style={s.txMerchant} numberOfLines={1}>
                            {tx.merchant || tx.category || "Expense"}
                          </Text>
                          <Text style={s.txDate}>
                            {new Date(tx.date).toLocaleDateString("en-IN", {
                              day: "numeric",
                              month: "short",
                            })}{" "}
                            • {tx.paymentMethod || "UPI"}
                          </Text>
                        </View>
                        <Text style={s.txAmount}>
                          -{hideBalances ? "••••" : formatINR(tx.amount)}
                        </Text>
                      </View>
                    ))
                  )}
                </ScrollView>

                {/* Quick Action Button */}
                {onAddTransactionCategory && (
                  <Pressable
                    style={[
                      s.addCategoryTxBtn,
                      { backgroundColor: selectedBubble.color },
                    ]}
                    onPress={() => {
                      const catName = selectedBubble.name;
                      setSelectedBubble(null);
                      onAddTransactionCategory(catName);
                    }}
                  >
                    <Ionicons name="add-circle" size={18} color={colors.onPrimary} />
                    <Text style={s.addCategoryTxBtnText}>
                      Add Expense in {selectedBubble.name}
                    </Text>
                  </Pressable>
                )}
              </>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const createStyles = (colors: ThemeColors, isLight: boolean) => StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderColor: isLight ? colors.border : "rgba(16, 185, 129, 0.22)",
    borderWidth: 1,
    borderRadius: 22,
    padding: 18,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: isLight ? 0.08 : 0.3,
    shadowRadius: 12,
    elevation: isLight ? 3 : 6,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 16,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  title: {
    fontSize: 16,
    fontWeight: "900",
    color: colors.text,
    letterSpacing: -0.2,
  },
  subtitle: {
    fontSize: 11,
    color: colors.secondary,
    fontWeight: "600",
    marginTop: 2,
    maxWidth: 240,
  },
  modeToggle: {
    flexDirection: "row",
    backgroundColor: colors.surface,
    borderRadius: 10,
    padding: 2,
    borderWidth: 1,
    borderColor: colors.border,
  },
  modeBtn: {
    paddingVertical: 5,
    paddingHorizontal: 8,
    borderRadius: 8,
  },
  modeBtnActive: {
    backgroundColor: colors.green,
  },
  cloudContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 8,
  },
  bubblesCluster: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    alignItems: "center",
    gap: 12,
    maxWidth: 360,
  },
  bubbleWrapper: {
    margin: 2,
  },
  bubbleCircle: {
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1.5,
    padding: 6,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: isLight ? 0.08 : 0.25,
    shadowRadius: 6,
    elevation: isLight ? 2 : 4,
  },
  bubblePressed: {
    transform: [{ scale: 0.95 }],
    opacity: 0.85,
  },
  bubbleIconCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 2,
  },
  bubbleName: {
    fontSize: 9.5,
    fontWeight: "800",
    color: colors.text,
    textAlign: "center",
  },
  bubbleAmount: {
    fontSize: 11,
    fontWeight: "900",
    color: colors.text,
    textAlign: "center",
    marginTop: 1,
  },
  bubblePctBadge: {
    backgroundColor: isLight ? colors.card : "rgba(0, 0, 0, 0.35)",
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 6,
    marginTop: 2,
  },
  bubblePctText: {
    fontSize: 8.5,
    fontWeight: "900",
  },
  cloudFooter: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 14,
  },
  cloudFooterText: {
    fontSize: 10,
    color: colors.secondary,
    fontWeight: "600",
  },
  listContainer: {
    gap: 12,
  },
  listItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 4,
  },
  listIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  listHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 5,
  },
  listName: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.text,
  },
  listAmount: {
    fontSize: 13,
    fontWeight: "800",
    color: colors.secondary,
  },
  listTrack: {
    height: 6,
    backgroundColor: colors.surface,
    borderRadius: 3,
    overflow: "hidden",
  },
  listFill: {
    height: "100%",
    borderRadius: 3,
  },
  listPct: {
    fontSize: 12,
    fontWeight: "900",
    marginLeft: 10,
    width: 36,
    textAlign: "right",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: isLight ? "rgba(15, 23, 42, 0.48)" : "rgba(0, 0, 0, 0.75)",
    justifyContent: "flex-end",
  },
  modalSheet: {
    backgroundColor: colors.card,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    padding: 20,
    borderWidth: 1,
    borderColor: isLight ? colors.border : "rgba(16, 185, 129, 0.3)",
    maxHeight: "80%",
  },
  sheetHandle: {
    width: 40,
    height: 4,
    backgroundColor: colors.surfaceLight,
    borderRadius: 2,
    alignSelf: "center",
    marginBottom: 16,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },
  modalCategoryIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
  },
  modalTitle: {
    fontSize: 19,
    fontWeight: "900",
    color: colors.text,
  },
  modalSubtitle: {
    fontSize: 11.5,
    color: colors.secondary,
    fontWeight: "600",
    marginTop: 2,
  },
  modalCloseBtn: {
    padding: 6,
  },
  statsRibbon: {
    flexDirection: "row",
    backgroundColor: colors.cardElevated,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 16,
  },
  statBox: {
    flex: 1,
    alignItems: "center",
  },
  statLabel: {
    fontSize: 10,
    color: colors.muted,
    fontWeight: "700",
    textTransform: "uppercase",
  },
  statVal: {
    fontSize: 15,
    fontWeight: "900",
    color: colors.text,
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    backgroundColor: colors.border,
  },
  subHeaderTitle: {
    fontSize: 12,
    fontWeight: "800",
    color: colors.secondary,
    marginBottom: 10,
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  txScroll: {
    maxHeight: 220,
    marginBottom: 14,
  },
  emptyTxBox: {
    alignItems: "center",
    paddingVertical: 20,
    gap: 6,
  },
  emptyTxText: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: "600",
  },
  txRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  txMerchant: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.text,
  },
  txDate: {
    fontSize: 10.5,
    color: colors.muted,
    fontWeight: "600",
    marginTop: 1,
  },
  txAmount: {
    fontSize: 13.5,
    fontWeight: "900",
    color: colors.red,
  },
  addCategoryTxBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
    borderRadius: 14,
    marginTop: 6,
  },
  addCategoryTxBtnText: {
    fontSize: 13,
    fontWeight: "900",
    color: colors.onPrimary,
  },
});

