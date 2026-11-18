import React, { useMemo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { formatCurrency } from "../lib/finance";
import { useFinanceStore } from "../lib/store";

export const SubscriptionRenewalCard: React.FC = () => {
  const recurring = useFinanceStore((state) => state.recurring);
  const subscriptions = useMemo(() => recurring.filter((item) => item.active && item.type === "expense" && /subscription|stream|membership|software|cloud/i.test(`${item.name} ${item.category}`)).slice(0, 4), [recurring]);
  const monthlyTotal = subscriptions.reduce((sum, item) => sum + (item.frequency === "weekly" ? item.amount * 52 / 12 : item.frequency === "yearly" ? item.amount / 12 : item.amount), 0);

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.iconBox}><Ionicons name="calendar-outline" size={18} color="#F59E0B" /></View>
        <View style={styles.headerText}>
          <Text style={styles.title}>RECORDED SUBSCRIPTIONS</Text>
          <Text style={styles.subtitle}>Matched from your recurring expense names</Text>
        </View>
      </View>
      {subscriptions.length === 0 ? (
        <Text style={styles.empty}>No subscription entries found in recurring expenses. No bank scan is connected.</Text>
      ) : (
        <>
          <View style={styles.summary}><Text style={styles.summaryLabel}>Monthly equivalent</Text><Text style={styles.total}>{formatCurrency(monthlyTotal)}</Text></View>
          {subscriptions.map((item) => (
            <View key={item.id} style={styles.row}>
              <View style={styles.ruleText}>
                <Text style={styles.name} numberOfLines={1}>{item.name}</Text>
                <Text style={styles.meta}>{item.frequency} · due {new Date(item.nextRun).toLocaleDateString("en-IN")}</Text>
              </View>
              <Text style={styles.amount}>{formatCurrency(item.amount)}</Text>
            </View>
          ))}
        </>
      )}
      <Pressable accessibilityRole="button" accessibilityLabel="Open recurring payments" onPress={() => router.push("/recurring")} style={({ pressed }) => [styles.action, pressed && styles.pressed]}>
        <Text style={styles.actionText}>Review recurring entries</Text><Ionicons name="arrow-forward" size={15} color="#F59E0B" />
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  card: { backgroundColor: "#111827", borderRadius: 20, padding: 16, marginHorizontal: 16, marginTop: 14, borderWidth: 1, borderColor: "rgba(245,158,11,0.18)", gap: 12 },
  header: { flexDirection: "row", alignItems: "center", gap: 10 },
  iconBox: { width: 36, height: 36, borderRadius: 10, backgroundColor: "rgba(245,158,11,0.14)", alignItems: "center", justifyContent: "center" },
  headerText: { flex: 1 },
  title: { color: "#F8FAFC", fontSize: 12, fontWeight: "900", letterSpacing: 0.4 },
  subtitle: { color: "#94A3B8", fontSize: 11, marginTop: 2 },
  empty: { color: "#94A3B8", fontSize: 12, lineHeight: 18 },
  summary: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 12, borderRadius: 12, backgroundColor: "#0D131F" },
  summaryLabel: { color: "#94A3B8", fontSize: 11 },
  total: { color: "#F8FAFC", fontSize: 14, fontWeight: "800" },
  row: { minHeight: 40, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  ruleText: { flex: 1 },
  name: { color: "#E2E8F0", fontSize: 12, fontWeight: "700" },
  meta: { color: "#64748B", fontSize: 10, marginTop: 2 },
  amount: { color: "#F8FAFC", fontSize: 12, fontWeight: "800" },
  action: { minHeight: 40, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, borderRadius: 10, backgroundColor: "rgba(245,158,11,0.08)" },
  actionText: { color: "#F59E0B", fontSize: 12, fontWeight: "800" },
  pressed: { opacity: 0.75 },
});
