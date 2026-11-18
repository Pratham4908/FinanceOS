import React, { useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Transaction } from "../lib/types";
import { formatCurrency } from "../lib/finance";

interface MerchantCashbackScannerCardProps {
  transactions: Transaction[];
}

export const MerchantCashbackScannerCard: React.FC<MerchantCashbackScannerCardProps> = ({ transactions }) => {
  const merchants = useMemo(() => {
    const totals = new Map<string, number>();
    transactions.forEach((transaction) => {
      if (transaction.type !== "expense" || !transaction.merchant?.trim()) return;
      const name = transaction.merchant.trim();
      totals.set(name, (totals.get(name) ?? 0) + Math.abs(transaction.amount));
    });
    return [...totals.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3);
  }, [transactions]);

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.iconBox}><Ionicons name="pricetags-outline" size={18} color="#EC4899" /></View>
        <View style={styles.headerText}>
          <Text style={styles.title}>MERCHANT SPENDING</Text>
          <Text style={styles.subtitle}>From expenses with a merchant name</Text>
        </View>
      </View>
      {merchants.length === 0 ? <Text style={styles.empty}>No merchant-tagged expenses to summarize yet.</Text> : merchants.map(([name, amount]) => (
        <View key={name} style={styles.row}>
          <Text style={styles.name} numberOfLines={1}>{name}</Text>
          <Text style={styles.amount}>{formatCurrency(amount)}</Text>
        </View>
      ))}
      <View style={styles.noteBox}>
        <Ionicons name="information-circle-outline" size={15} color="#EC4899" />
        <Text style={styles.note}>Cashback rewards are not estimated because card reward terms are not connected.</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: { backgroundColor: "#111827", borderWidth: 1, borderColor: "rgba(236,72,153,0.2)", borderRadius: 20, padding: 16, marginHorizontal: 16, marginVertical: 10, gap: 12 },
  header: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 2 },
  iconBox: { width: 36, height: 36, borderRadius: 10, backgroundColor: "rgba(236,72,153,0.15)", alignItems: "center", justifyContent: "center" },
  headerText: { flex: 1 },
  title: { fontSize: 12, fontWeight: "900", color: "#F8FAFC", letterSpacing: 0.4 },
  subtitle: { fontSize: 11, color: "#94A3B8", marginTop: 2 },
  empty: { color: "#94A3B8", fontSize: 12, lineHeight: 18 },
  row: { minHeight: 34, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, borderBottomWidth: 1, borderBottomColor: "rgba(255,255,255,0.06)" },
  name: { flex: 1, color: "#E2E8F0", fontSize: 12, fontWeight: "700" },
  amount: { color: "#F8FAFC", fontSize: 12, fontWeight: "800" },
  noteBox: { flexDirection: "row", alignItems: "center", gap: 7, paddingVertical: 8 },
  note: { flex: 1, color: "#94A3B8", fontSize: 10, lineHeight: 15 },
});
