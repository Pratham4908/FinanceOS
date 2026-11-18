import React, { useMemo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { RecurringRule, useFinanceStore } from "../lib/store";
import { formatCurrency } from "../lib/finance";
import { Transaction } from "../lib/types";

interface RecurringReviewProps {
  recurring?: RecurringRule[];
  transactions?: Transaction[];
}

export const VampireDrainDetectorCard: React.FC<RecurringReviewProps> = ({ recurring = [] }) => {
  const storeRecurring = useFinanceStore((state) => state.recurring);
  const rules = recurring.length > 0 ? recurring : storeRecurring;
  const activeExpenses = useMemo(() => rules.filter((rule) => rule.active && rule.type === "expense"), [rules]);
  const monthlyTotal = activeExpenses.reduce((sum, rule) => sum + (rule.frequency === "weekly" ? rule.amount * 52 / 12 : rule.frequency === "yearly" ? rule.amount / 12 : rule.amount), 0);

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.iconBox}><Ionicons name="repeat-outline" size={18} color="#F59E0B" /></View>
        <View style={styles.headerText}>
          <Text style={styles.title}>RECORDED RECURRING EXPENSES</Text>
          <Text style={styles.subtitle}>Items you have scheduled in this ledger</Text>
        </View>
      </View>
      {activeExpenses.length === 0 ? (
        <Text style={styles.empty}>No active recurring expenses are recorded. This does not scan bank activity.</Text>
      ) : (
        <>
          <View style={styles.summary}>
            <Text style={styles.summaryLabel}>Estimated monthly equivalent</Text>
            <Text style={styles.summaryValue}>{formatCurrency(monthlyTotal)}</Text>
          </View>
          {activeExpenses.slice(0, 4).map((rule) => (
            <View key={rule.id} style={styles.row}>
              <View style={styles.ruleText}>
                <Text style={styles.ruleName} numberOfLines={1}>{rule.name}</Text>
                <Text style={styles.ruleMeta}>{rule.frequency} · next run {new Date(rule.nextRun).toLocaleDateString("en-IN")}</Text>
              </View>
              <Text style={styles.amount}>{formatCurrency(rule.amount)}</Text>
            </View>
          ))}
        </>
      )}
      <Pressable accessibilityRole="button" accessibilityLabel="Manage recurring payments" onPress={() => router.push("/recurring")} style={({ pressed }) => [styles.action, pressed && styles.pressed]}>
        <Text style={styles.actionText}>Manage recurring payments</Text>
        <Ionicons name="arrow-forward" size={15} color="#F59E0B" />
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  card: { backgroundColor: "#111827", borderRadius: 20, padding: 16, marginHorizontal: 16, marginTop: 14, borderWidth: 1, borderColor: "rgba(245,158,11,0.18)", gap: 12 },
  header: { flexDirection: "row", alignItems: "center", gap: 10 },
  iconBox: { width: 36, height: 36, borderRadius: 10, backgroundColor: "rgba(245,158,11,0.14)", alignItems: "center", justifyContent: "center" },
  headerText: { flex: 1 },
  title: { fontSize: 12, fontWeight: "900", color: "#F8FAFC", letterSpacing: 0.4 },
  subtitle: { fontSize: 11, color: "#94A3B8", marginTop: 2 },
  empty: { color: "#94A3B8", fontSize: 12, lineHeight: 18 },
  summary: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 12, borderRadius: 12, backgroundColor: "#0D131F" },
  summaryLabel: { color: "#94A3B8", fontSize: 11 },
  summaryValue: { color: "#F8FAFC", fontSize: 14, fontWeight: "800" },
  row: { minHeight: 42, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  ruleText: { flex: 1 },
  ruleName: { color: "#E2E8F0", fontSize: 12, fontWeight: "700" },
  ruleMeta: { color: "#64748B", fontSize: 10, marginTop: 2 },
  amount: { color: "#F8FAFC", fontSize: 12, fontWeight: "800" },
  action: { minHeight: 40, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, borderRadius: 10, backgroundColor: "rgba(245,158,11,0.08)" },
  actionText: { color: "#F59E0B", fontSize: 12, fontWeight: "800" },
  pressed: { opacity: 0.75 },
});
