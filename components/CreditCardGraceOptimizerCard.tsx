import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { formatCurrency } from "../lib/finance";
import { useFinanceStore } from "../lib/store";

export const CreditCardGraceOptimizerCard: React.FC = () => {
  const cards = useFinanceStore((state) => state.accounts.filter((account) => account.type === "credit_card"));

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.iconBox}><Ionicons name="card-outline" size={18} color="#38BDF8" /></View>
        <View style={styles.headerText}>
          <Text style={styles.title}>CREDIT CARD ACCOUNTS</Text>
          <Text style={styles.subtitle}>Balances recorded in this ledger</Text>
        </View>
      </View>
      {cards.length === 0 ? (
        <Text style={styles.empty}>No credit card accounts have been added.</Text>
      ) : cards.slice(0, 4).map((card) => (
        <View key={card.id} style={styles.row}>
          <View style={styles.cardInfo}>
            <Text style={styles.name} numberOfLines={1}>{card.name}</Text>
            <Text style={styles.meta}>{card.institution || "Institution not recorded"}</Text>
          </View>
          <Text style={styles.balance}>{formatCurrency(Math.abs(card.balance))}</Text>
        </View>
      ))}
      <Text style={styles.note}>Statement dates, limits, and grace periods are not stored, so a best-card recommendation is unavailable.</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Manage credit card accounts" onPress={() => router.push("/(tabs)/accounts")} style={({ pressed }) => [styles.action, pressed && styles.pressed]}>
        <Text style={styles.actionText}>Manage accounts</Text><Ionicons name="arrow-forward" size={15} color="#38BDF8" />
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  card: { backgroundColor: "#111827", borderRadius: 20, padding: 16, marginHorizontal: 16, marginTop: 14, borderWidth: 1, borderColor: "rgba(56,189,248,0.2)", gap: 12 },
  header: { flexDirection: "row", alignItems: "center", gap: 10 },
  iconBox: { width: 36, height: 36, borderRadius: 10, backgroundColor: "rgba(56,189,248,0.14)", alignItems: "center", justifyContent: "center" },
  headerText: { flex: 1 },
  title: { color: "#F8FAFC", fontSize: 12, fontWeight: "900", letterSpacing: 0.4 },
  subtitle: { color: "#94A3B8", fontSize: 11, marginTop: 2 },
  empty: { color: "#94A3B8", fontSize: 12, lineHeight: 18 },
  row: { minHeight: 40, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  cardInfo: { flex: 1 },
  name: { color: "#E2E8F0", fontSize: 12, fontWeight: "700" },
  meta: { color: "#64748B", fontSize: 10, marginTop: 2 },
  balance: { color: "#F8FAFC", fontSize: 12, fontWeight: "800" },
  note: { color: "#94A3B8", fontSize: 10, lineHeight: 15 },
  action: { minHeight: 40, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, borderRadius: 10, backgroundColor: "rgba(56,189,248,0.08)" },
  actionText: { color: "#38BDF8", fontSize: 12, fontWeight: "800" },
  pressed: { opacity: 0.75 },
});
