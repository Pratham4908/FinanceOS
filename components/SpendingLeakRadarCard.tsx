import React, { useMemo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { formatCurrency } from "../lib/finance";
import { useFinanceStore } from "../lib/store";

export const SpendingLeakRadarCard: React.FC = () => {
  const transactions = useFinanceStore((state) => state.transactions);
  const categories = useMemo(() => {
    const now = new Date();
    const totals = new Map<string, number>();
    transactions.forEach((transaction) => {
      const date = new Date(transaction.date);
      if (transaction.type !== "expense" || !Number.isFinite(date.getTime()) || date.getFullYear() !== now.getFullYear() || date.getMonth() !== now.getMonth()) return;
      const category = transaction.category?.trim() || "Uncategorized";
      totals.set(category, (totals.get(category) ?? 0) + Math.abs(transaction.amount));
    });
    return [...totals.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3);
  }, [transactions]);
  const total = categories.reduce((sum, [, amount]) => sum + amount, 0);

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.iconBox}><Ionicons name="pie-chart-outline" size={18} color="#38BDF8" /></View>
        <View style={styles.headerText}>
          <Text style={styles.title}>SPENDING BY CATEGORY</Text>
          <Text style={styles.subtitle}>Current month · recorded expenses</Text>
        </View>
      </View>
      {categories.length === 0 ? (
        <Text style={styles.empty}>No expense records for this month yet.</Text>
      ) : (
        <>
          {categories.map(([category, amount]) => (
            <View key={category} style={styles.row}>
              <Text style={styles.category} numberOfLines={1}>{category}</Text>
              <Text style={styles.amount}>{formatCurrency(amount)}</Text>
            </View>
          ))}
          <Text style={styles.note}>Top categories shown: {formatCurrency(total)} across these entries.</Text>
        </>
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Open transactions"
        onPress={() => router.push("/(tabs)/transactions")}
        style={({ pressed }) => [styles.action, pressed && styles.pressed]}
      >
        <Text style={styles.actionText}>Review transactions</Text>
        <Ionicons name="arrow-forward" size={15} color="#38BDF8" />
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  card: { backgroundColor: "#111827", borderRadius: 20, padding: 16, marginHorizontal: 16, marginTop: 14, borderWidth: 1, borderColor: "rgba(255,255,255,0.08)", gap: 12 },
  header: { flexDirection: "row", alignItems: "center", gap: 10 },
  iconBox: { width: 36, height: 36, borderRadius: 10, backgroundColor: "rgba(56,189,248,0.14)", alignItems: "center", justifyContent: "center" },
  headerText: { flex: 1 },
  title: { fontSize: 12, fontWeight: "900", color: "#F8FAFC", letterSpacing: 0.5 },
  subtitle: { fontSize: 11, color: "#94A3B8", marginTop: 2 },
  empty: { fontSize: 12, color: "#94A3B8", lineHeight: 18 },
  row: { minHeight: 34, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, borderBottomWidth: 1, borderBottomColor: "rgba(255,255,255,0.06)" },
  category: { flex: 1, color: "#E2E8F0", fontSize: 12, fontWeight: "700" },
  amount: { color: "#F8FAFC", fontSize: 12, fontWeight: "800" },
  note: { color: "#64748B", fontSize: 10 },
  action: { minHeight: 40, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, borderRadius: 10, backgroundColor: "rgba(56,189,248,0.09)" },
  actionText: { color: "#38BDF8", fontSize: 12, fontWeight: "800" },
  pressed: { opacity: 0.75 },
});
