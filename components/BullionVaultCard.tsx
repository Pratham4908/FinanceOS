import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { formatCurrency } from "../lib/finance";
import { useFinanceStore } from "../lib/store";

export const BullionVaultCard: React.FC = () => {
  const metals = useFinanceStore((state) => state.assets.filter((asset) => asset.type === "gold" || /gold|bullion|silver/i.test(asset.name)));
  const recordedValue = metals.reduce((sum, asset) => sum + asset.currentValue, 0);

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.iconBox}><Ionicons name="cube-outline" size={18} color="#EAB308" /></View>
        <View style={styles.headerText}>
          <Text style={styles.title}>RECORDED PRECIOUS METAL ASSETS</Text>
          <Text style={styles.subtitle}>Asset values entered in your ledger</Text>
        </View>
      </View>
      {metals.length === 0 ? <Text style={styles.empty}>No gold or silver assets are recorded.</Text> : (
        <>
          <View style={styles.summary}><Text style={styles.summaryLabel}>Recorded current value</Text><Text style={styles.total}>{formatCurrency(recordedValue)}</Text></View>
          {metals.slice(0, 4).map((asset) => (
            <View key={asset.id} style={styles.row}>
              <Text style={styles.name} numberOfLines={1}>{asset.name}</Text>
              <Text style={styles.amount}>{formatCurrency(asset.currentValue)}</Text>
            </View>
          ))}
        </>
      )}
      <Text style={styles.note}>Live metal prices, weight, and market gains are not connected.</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Manage assets" onPress={() => router.push("/assets")} style={({ pressed }) => [styles.action, pressed && styles.pressed]}>
        <Text style={styles.actionText}>Manage assets</Text><Ionicons name="arrow-forward" size={15} color="#EAB308" />
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  card: { backgroundColor: "#111827", borderRadius: 20, padding: 16, marginHorizontal: 16, marginTop: 14, borderWidth: 1, borderColor: "rgba(234,179,8,0.2)", gap: 12 },
  header: { flexDirection: "row", alignItems: "center", gap: 10 },
  iconBox: { width: 36, height: 36, borderRadius: 10, backgroundColor: "rgba(234,179,8,0.14)", alignItems: "center", justifyContent: "center" },
  headerText: { flex: 1 },
  title: { color: "#F8FAFC", fontSize: 12, fontWeight: "900", letterSpacing: 0.35 },
  subtitle: { color: "#94A3B8", fontSize: 11, marginTop: 2 },
  empty: { color: "#94A3B8", fontSize: 12, lineHeight: 18 },
  summary: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 12, borderRadius: 12, backgroundColor: "#0D131F" },
  summaryLabel: { color: "#94A3B8", fontSize: 11 },
  total: { color: "#F8FAFC", fontSize: 14, fontWeight: "800" },
  row: { minHeight: 36, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  name: { flex: 1, color: "#E2E8F0", fontSize: 12, fontWeight: "700" },
  amount: { color: "#F8FAFC", fontSize: 12, fontWeight: "800" },
  note: { color: "#94A3B8", fontSize: 10, lineHeight: 15 },
  action: { minHeight: 40, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, borderRadius: 10, backgroundColor: "rgba(234,179,8,0.08)" },
  actionText: { color: "#EAB308", fontSize: 12, fontWeight: "800" },
  pressed: { opacity: 0.75 },
});
