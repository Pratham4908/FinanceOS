import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { formatCurrency } from "../lib/finance";
import { useFinanceStore } from "../lib/store";

export const SgbTrackerCard: React.FC = () => {
  const tranches = useFinanceStore((state) => state.holdings.filter((holding) => /\bsgb\b|sovereign gold/i.test(`${holding.symbol} ${holding.name}`)));
  const totalValue = tranches.reduce((sum, holding) => sum + holding.quantity * holding.currentPrice, 0);

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.iconBox}><Ionicons name="ribbon-outline" size={18} color="#EAB308" /></View>
        <View style={styles.headerText}>
          <Text style={styles.title}>SOVEREIGN GOLD BOND RECORDS</Text>
          <Text style={styles.subtitle}>Matched from holdings saved in your ledger</Text>
        </View>
      </View>
      {tranches.length === 0 ? (
        <Text style={styles.empty}>No SGB holdings are recorded. Coupon dates, maturity details, and RBI pricing are not connected.</Text>
      ) : (
        <>
          <View style={styles.summary}><Text style={styles.summaryLabel}>Value from saved holding prices</Text><Text style={styles.total}>{formatCurrency(totalValue)}</Text></View>
          {tranches.slice(0, 4).map((holding) => (
            <View key={holding.id} style={styles.row}>
              <Text style={styles.name} numberOfLines={1}>{holding.name} ({holding.quantity})</Text>
              <Text style={styles.amount}>{formatCurrency(holding.quantity * holding.currentPrice)}</Text>
            </View>
          ))}
        </>
      )}
      <Pressable accessibilityRole="button" accessibilityLabel="Open investment holdings" onPress={() => router.push("/investments")} style={({ pressed }) => [styles.action, pressed && styles.pressed]}>
        <Text style={styles.actionText}>Review investments</Text><Ionicons name="arrow-forward" size={15} color="#EAB308" />
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  card: { backgroundColor: "#111827", borderWidth: 1, borderColor: "rgba(234,179,8,0.2)", borderRadius: 20, padding: 16, marginHorizontal: 16, marginVertical: 10, gap: 12 },
  header: { flexDirection: "row", alignItems: "center", gap: 10 },
  iconBox: { width: 36, height: 36, borderRadius: 10, backgroundColor: "rgba(234,179,8,0.14)", alignItems: "center", justifyContent: "center" },
  headerText: { flex: 1 },
  title: { color: "#F8FAFC", fontSize: 12, fontWeight: "900", letterSpacing: 0.35 },
  subtitle: { color: "#94A3B8", fontSize: 11, marginTop: 2 },
  empty: { color: "#94A3B8", fontSize: 12, lineHeight: 18 },
  summary: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, padding: 12, borderRadius: 12, backgroundColor: "#0D131F" },
  summaryLabel: { flex: 1, color: "#94A3B8", fontSize: 11 },
  total: { color: "#F8FAFC", fontSize: 13, fontWeight: "800" },
  row: { minHeight: 36, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  name: { flex: 1, color: "#E2E8F0", fontSize: 11, fontWeight: "700" },
  amount: { color: "#F8FAFC", fontSize: 12, fontWeight: "800" },
  action: { minHeight: 40, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, borderRadius: 10, backgroundColor: "rgba(234,179,8,0.08)" },
  actionText: { color: "#EAB308", fontSize: 12, fontWeight: "800" },
  pressed: { opacity: 0.75 },
});
