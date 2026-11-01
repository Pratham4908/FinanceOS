import React, { useState } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import * as Haptics from "expo-haptics";
import { Ionicons } from "@expo/vector-icons";
import {
  computeRoundUpVault,
  RoundUpTier,
  RoundUpVaultSummary,
} from "../lib/roundUpVault";

interface RoundUpVaultCardProps {
  transactions?: Array<{
    id: string;
    merchant?: string;
    category?: string;
    amount: number;
    type: string;
    date: string;
  }>;
}

export const RoundUpVaultCard: React.FC<RoundUpVaultCardProps> = ({
  transactions = [
    { id: "1", merchant: "Starbucks Coffee", amount: 284, type: "expense", date: "2026-10-31" },
    { id: "2", merchant: "Uber Premier", amount: 412, type: "expense", date: "2026-10-30" },
    { id: "3", merchant: "Nature's Basket", amount: 1365, type: "expense", date: "2026-10-29" },
    { id: "4", merchant: "BookMyShow", amount: 620, type: "expense", date: "2026-10-28" },
    { id: "5", merchant: "Swiggy Gourmet", amount: 840, type: "expense", date: "2026-10-27" },
  ],
}) => {
  const [selectedTier, setSelectedTier] = useState<RoundUpTier>(50);
  const [isSwept, setIsSwept] = useState(false);

  const vault: RoundUpVaultSummary = computeRoundUpVault(transactions, selectedTier);

  const handleSelectTier = (tier: RoundUpTier) => {
    try {
      if (Platform.OS !== "web") {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
    } catch {}
    setSelectedTier(tier);
  };

  const handleSweep = () => {
    try {
      if (Platform.OS !== "web") {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    } catch {}
    setIsSwept(true);
    setTimeout(() => setIsSwept(false), 4000);
  };

  return (
    <View style={styles.cardContainer}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.iconBox}>
            <Ionicons name="sparkles" size={18} color="#F59E0B" />
          </View>
          <View>
            <Text style={styles.title}>MICRO-INVESTING ROUND-UP VAULT</Text>
            <Text style={styles.subtitle}>Spare Change Automated Compounding</Text>
          </View>
        </View>

        {/* Tier Selector Pills */}
        <View style={styles.tierSelector}>
          {([10, 50, 100] as RoundUpTier[]).map((tier) => (
            <Pressable
              key={tier}
              onPress={() => handleSelectTier(tier)}
              style={[
                styles.tierPill,
                selectedTier === tier && styles.tierPillActive,
              ]}
            >
              <Text
                style={[
                  styles.tierText,
                  selectedTier === tier && styles.tierTextActive,
                ]}
              >
                ₹{tier}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {/* Main Spare Change Hero Panel */}
      <View style={styles.heroPanel}>
        <View style={styles.heroLeft}>
          <Text style={styles.heroLabel}>ACCUMULATED SPARE CHANGE</Text>
          <Text style={styles.heroAmount}>
            ₹{vault.accumulatedSpareChange.toLocaleString("en-IN")}
          </Text>
          <Text style={styles.heroSub}>
            From {vault.totalTransactionsCount} daily spends (rounded to nearest ₹{selectedTier})
          </Text>
        </View>

        <Pressable
          onPress={handleSweep}
          disabled={isSwept}
          style={({ pressed }) => [
            styles.sweepBtn,
            isSwept && styles.sweepBtnSuccess,
            pressed && { transform: [{ scale: 0.96 }] },
          ]}
        >
          <Ionicons
            name={isSwept ? "checkmark-circle" : "arrow-forward-circle"}
            size={16}
            color="#000000"
          />
          <Text style={styles.sweepBtnText}>
            {isSwept ? "Swept to Gold!" : "Sweep to Gold"}
          </Text>
        </Pressable>
      </View>

      {/* 5-Year & 10-Year Compounding Projection Visualizer */}
      <View style={styles.projectionCard}>
        <Text style={styles.projectionTitle}>COMPOUNDING POTENTIAL (@ 12% P.A.)</Text>
        <View style={styles.projectionRow}>
          <View style={styles.projectionBox}>
            <Text style={styles.projYears}>5 YEARS</Text>
            <Text style={styles.projAmount}>
              ₹{(vault.projected5YearGrowth / 100000).toFixed(2)} L
            </Text>
            <Text style={styles.projNote}>
              ₹{vault.projected5YearGrowth.toLocaleString("en-IN")} total
            </Text>
          </View>

          <View style={styles.projDivider} />

          <View style={styles.projectionBox}>
            <Text style={[styles.projYears, { color: "#34D399" }]}>10 YEARS</Text>
            <Text style={[styles.projAmount, { color: "#34D399" }]}>
              ₹{(vault.projected10YearGrowth / 100000).toFixed(2)} L
            </Text>
            <Text style={styles.projNote}>
              ₹{vault.projected10YearGrowth.toLocaleString("en-IN")} total
            </Text>
          </View>
        </View>
      </View>

      {/* Recent Round-Ups Feed */}
      <View style={styles.recentFeedBox}>
        <Text style={styles.feedTitle}>RECENT SPARE CHANGE CONTRIBUTIONS</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.feedRow}>
          {vault.recentRoundUps.map((item) => (
            <View key={item.id} style={styles.roundUpChip}>
              <View style={styles.chipTop}>
                <Text style={styles.chipMerchant} numberOfLines={1}>
                  {item.merchant}
                </Text>
                <Text style={styles.chipSpare}>+₹{item.spareChange}</Text>
              </View>
              <Text style={styles.chipMeta}>
                ₹{item.originalAmount} → ₹{item.roundedAmount}
              </Text>
            </View>
          ))}
        </ScrollView>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  cardContainer: {
    backgroundColor: "#111827",
    borderRadius: 22,
    padding: 16,
    marginHorizontal: 16,
    marginTop: 14,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    gap: 12,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "rgba(245, 158, 11, 0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 12,
    fontWeight: "900",
    color: "#FFFFFF",
    letterSpacing: 0.6,
  },
  subtitle: {
    fontSize: 11,
    color: "#94A3B8",
    marginTop: 2,
  },
  tierSelector: {
    flexDirection: "row",
    backgroundColor: "#0D131F",
    borderRadius: 10,
    padding: 2,
    gap: 2,
  },
  tierPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  tierPillActive: {
    backgroundColor: "#F59E0B",
  },
  tierText: {
    fontSize: 10,
    fontWeight: "800",
    color: "#64748B",
  },
  tierTextActive: {
    color: "#000000",
  },
  heroPanel: {
    flexDirection: "row",
    backgroundColor: "#0D131F",
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: "rgba(245, 158, 11, 0.2)",
    alignItems: "center",
    justifyContent: "space-between",
  },
  heroLeft: {
    flex: 1,
  },
  heroLabel: {
    fontSize: 9,
    fontWeight: "800",
    color: "#94A3B8",
    letterSpacing: 0.5,
  },
  heroAmount: {
    fontSize: 22,
    fontWeight: "900",
    color: "#F59E0B",
    marginTop: 2,
  },
  heroSub: {
    fontSize: 10,
    color: "#64748B",
    marginTop: 3,
  },
  sweepBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "#F59E0B",
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
  },
  sweepBtnSuccess: {
    backgroundColor: "#10B981",
  },
  sweepBtnText: {
    fontSize: 11,
    fontWeight: "900",
    color: "#000000",
  },
  projectionCard: {
    backgroundColor: "#0D131F",
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.05)",
    gap: 8,
  },
  projectionTitle: {
    fontSize: 10,
    fontWeight: "800",
    color: "#64748B",
    letterSpacing: 0.5,
  },
  projectionRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  projectionBox: {
    flex: 1,
    alignItems: "center",
  },
  projDivider: {
    width: 1,
    height: 36,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
  },
  projYears: {
    fontSize: 10,
    fontWeight: "800",
    color: "#F59E0B",
  },
  projAmount: {
    fontSize: 18,
    fontWeight: "900",
    color: "#F59E0B",
    marginTop: 2,
  },
  projNote: {
    fontSize: 10,
    color: "#64748B",
    marginTop: 2,
  },
  recentFeedBox: {
    gap: 8,
  },
  feedTitle: {
    fontSize: 10,
    fontWeight: "800",
    color: "#64748B",
    letterSpacing: 0.5,
  },
  feedRow: {
    gap: 8,
  },
  roundUpChip: {
    backgroundColor: "rgba(255, 255, 255, 0.04)",
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    width: 130,
  },
  chipTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  chipMerchant: {
    fontSize: 11,
    fontWeight: "700",
    color: "#E2E8F0",
    flex: 1,
  },
  chipSpare: {
    fontSize: 11,
    fontWeight: "900",
    color: "#10B981",
  },
  chipMeta: {
    fontSize: 9,
    color: "#64748B",
    marginTop: 3,
  },
});

