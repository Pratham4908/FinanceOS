import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { formatCurrency } from "../lib/finance";
import { useFinanceStore } from "../lib/store";

export const SocialSavingsArenaCard: React.FC = () => {
  const goals = useFinanceStore((state) => state.goals).slice(0, 3);

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.iconBox}><Ionicons name="flag-outline" size={18} color="#34D399" /></View>
        <View style={styles.headerText}>
          <Text style={styles.title}>SAVINGS GOALS</Text>
          <Text style={styles.subtitle}>Progress from goals saved in this ledger</Text>
        </View>
      </View>

      {goals.length === 0 ? (
        <Text style={styles.empty}>No goals yet. Add one to track your progress here.</Text>
      ) : goals.map((goal) => {
        const progress = goal.target > 0 ? Math.min(100, Math.max(0, goal.current / goal.target * 100)) : 0;
        return (
          <View key={goal.id} style={styles.goalRow}>
            <View style={styles.goalHeading}>
              <Text style={styles.goalName} numberOfLines={1}>{goal.name}</Text>
              <Text style={styles.goalAmount}>{Math.round(progress)}%</Text>
            </View>
            <View style={styles.track} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(progress) }}>
              <View style={[styles.fill, { width: `${progress}%` }]} />
            </View>
            <Text style={styles.goalDetail}>{formatCurrency(goal.current)} of {formatCurrency(goal.target)}</Text>
          </View>
        );
      })}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Open savings goals"
        onPress={() => router.push("/goals")}
        style={({ pressed }) => [styles.action, pressed && styles.pressed]}
      >
        <Text style={styles.actionText}>Manage goals</Text>
        <Ionicons name="arrow-forward" size={15} color="#34D399" />
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  card: { backgroundColor: "#111827", borderRadius: 20, padding: 16, marginHorizontal: 16, marginTop: 14, borderWidth: 1, borderColor: "rgba(255,255,255,0.08)", gap: 14 },
  header: { flexDirection: "row", alignItems: "center", gap: 10 },
  iconBox: { width: 36, height: 36, borderRadius: 10, backgroundColor: "rgba(52,211,153,0.14)", alignItems: "center", justifyContent: "center" },
  headerText: { flex: 1 },
  title: { fontSize: 12, fontWeight: "900", color: "#F8FAFC", letterSpacing: 0.5 },
  subtitle: { fontSize: 11, color: "#94A3B8", marginTop: 2 },
  empty: { fontSize: 12, color: "#94A3B8", lineHeight: 18 },
  goalRow: { gap: 6 },
  goalHeading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  goalName: { flex: 1, color: "#E2E8F0", fontSize: 12, fontWeight: "700" },
  goalAmount: { color: "#34D399", fontSize: 12, fontWeight: "800" },
  track: { height: 7, borderRadius: 4, backgroundColor: "#263244", overflow: "hidden" },
  fill: { height: "100%", borderRadius: 4, backgroundColor: "#34D399" },
  goalDetail: { color: "#94A3B8", fontSize: 10 },
  action: { minHeight: 40, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, borderRadius: 10, backgroundColor: "rgba(52,211,153,0.09)" },
  actionText: { color: "#34D399", fontSize: 12, fontWeight: "800" },
  pressed: { opacity: 0.75 },
});
