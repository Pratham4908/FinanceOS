import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { formatCurrency } from "../lib/finance";

interface LedgerSnapshotProps {
  income?: number;
  expenses?: number;
  liquidCash?: number;
  investmentValue?: number;
  totalDebt?: number;
}

export const PeerCohortBenchmarkCard: React.FC<LedgerSnapshotProps> = ({
  income = 0,
  expenses = 0,
  liquidCash = 0,
  investmentValue = 0,
  totalDebt = 0,
}) => {
  const rows = [
    ["Income this month", income],
    ["Expenses this month", expenses],
    ["Liquid accounts", liquidCash],
    ["Investments recorded", investmentValue],
    ["Liabilities recorded", totalDebt],
  ] as const;

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.iconBox}><Ionicons name="analytics-outline" size={18} color="#A78BFA" /></View>
        <View style={styles.headerText}>
          <Text style={styles.title}>YOUR LEDGER SNAPSHOT</Text>
          <Text style={styles.subtitle}>Values calculated from records saved here</Text>
        </View>
      </View>
      {rows.map(([label, amount]) => (
        <View key={label} style={styles.row}>
          <Text style={styles.label}>{label}</Text>
          <Text style={styles.value}>{formatCurrency(amount)}</Text>
        </View>
      ))}
      <Text style={styles.note}>No peer cohort or external benchmark data is connected.</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  card: { backgroundColor: "#111827", borderRadius: 20, padding: 16, marginHorizontal: 16, marginVertical: 10, borderWidth: 1, borderColor: "rgba(167,139,250,0.22)", gap: 10 },
  header: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 4 },
  iconBox: { width: 36, height: 36, borderRadius: 10, backgroundColor: "rgba(167,139,250,0.14)", alignItems: "center", justifyContent: "center" },
  headerText: { flex: 1 },
  title: { fontSize: 12, fontWeight: "900", color: "#F8FAFC", letterSpacing: 0.5 },
  subtitle: { fontSize: 11, color: "#94A3B8", marginTop: 2 },
  row: { minHeight: 32, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  label: { flex: 1, color: "#CBD5E1", fontSize: 11 },
  value: { color: "#F8FAFC", fontSize: 12, fontWeight: "800" },
  note: { color: "#64748B", fontSize: 10, lineHeight: 15, marginTop: 2 },
});
