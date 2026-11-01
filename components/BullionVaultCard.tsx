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
  BullionHoldingItem,
  computeBullionPortfolio,
  CURRENT_SPOT_PRICES,
  DEFAULT_BULLION_HOLDINGS,
} from "../lib/bullionTracker";

export const BullionVaultCard: React.FC = () => {
  const [holdings] = useState<BullionHoldingItem[]>(DEFAULT_BULLION_HOLDINGS);
  const [activeTab, setActiveTab] = useState<"overview" | "holdings">("overview");

  const portfolio = computeBullionPortfolio(holdings);

  const handleTabChange = (tab: "overview" | "holdings") => {
    try {
      if (Platform.OS !== "web") {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
    } catch {}
    setActiveTab(tab);
  };

  return (
    <View style={styles.cardContainer}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.goldIconBox}>
            <Ionicons name="cube" size={18} color="#EAB308" />
          </View>
          <View>
            <Text style={styles.title}>PRECIOUS METALS & BULLION VAULT</Text>
            <Text style={styles.subtitle}>24K/22K Sovereign Gold & 999 Silver Tracker</Text>
          </View>
        </View>

        <View style={styles.spotTickerPill}>
          <Text style={styles.spotText}>24K: ₹{CURRENT_SPOT_PRICES.gold24kPerGram}/g</Text>
        </View>
      </View>

      {/* Main Valuation Panel */}
      <View style={styles.heroPanel}>
        <View style={styles.heroLeft}>
          <Text style={styles.heroLabel}>TOTAL BULLION VALUATION</Text>
          <Text style={styles.heroAmount}>
            ₹{portfolio.totalCurrentValue.toLocaleString("en-IN")}
          </Text>
          <View style={styles.pnlRow}>
            <View style={styles.pnlBadge}>
              <Ionicons name="trending-up" size={11} color="#10B981" />
              <Text style={styles.pnlText}>
                +₹{portfolio.totalProfitLoss.toLocaleString("en-IN")} (+{portfolio.pnlPercentage}%)
              </Text>
            </View>
            <Text style={styles.costText}>
              Invested: ₹{portfolio.totalInvestedCost.toLocaleString("en-IN")}
            </Text>
          </View>
        </View>

        <View style={styles.weightsStack}>
          <View style={styles.weightPill}>
            <Text style={styles.goldWeightText}>{portfolio.totalGoldGrams}g Gold</Text>
          </View>
          <View style={[styles.weightPill, styles.silverPill]}>
            <Text style={styles.silverWeightText}>{portfolio.totalSilverGrams}g Silver</Text>
          </View>
        </View>
      </View>

      {/* Sovereign Gold Goal Progress Bar */}
      <View style={styles.goalSection}>
        <View style={styles.goalHeaderRow}>
          <Text style={styles.goalLabel}>SOVEREIGN GOLD TARGET (50g)</Text>
          <Text style={styles.goalPct}>{portfolio.goldTargetProgressPercent}%</Text>
        </View>
        <View style={styles.goalTrack}>
          <View
            style={[
              styles.goalFill,
              { width: `${portfolio.goldTargetProgressPercent}%` },
            ]}
          />
        </View>
        <Text style={styles.goalSub}>
          {portfolio.totalGoldGrams}g accumulated • {(portfolio.goldTargetGrams - portfolio.totalGoldGrams).toFixed(1)}g to milestone
        </Text>
      </View>

      {/* Holdings Mini-Feed */}
      <View style={styles.holdingsSection}>
        <Text style={styles.sectionHeader}>VAULT ASSETS ({portfolio.holdings.length})</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.holdingsRow}>
          {portfolio.holdings.map((h) => (
            <View key={h.id} style={styles.holdingChip}>
              <View style={styles.chipTop}>
                <Text style={styles.holdingName} numberOfLines={1}>{h.name}</Text>
                <Text style={styles.holdingWeight}>{h.weightGrams}g</Text>
              </View>
              <Text style={styles.holdingValue}>
                ₹{h.currentValue.toLocaleString("en-IN")}
              </Text>
              <Text style={styles.holdingVault} numberOfLines={1}>
                📍 {h.vaultLocation}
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
  goldIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "rgba(234, 179, 8, 0.15)",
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
  spotTickerPill: {
    backgroundColor: "rgba(234, 179, 8, 0.12)",
    borderWidth: 1,
    borderColor: "rgba(234, 179, 8, 0.3)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
  },
  spotText: {
    fontSize: 10,
    fontWeight: "800",
    color: "#EAB308",
  },
  heroPanel: {
    flexDirection: "row",
    backgroundColor: "#0D131F",
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: "rgba(234, 179, 8, 0.25)",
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
    color: "#FACC15",
    marginTop: 2,
  },
  pnlRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 4,
    flexWrap: "wrap",
  },
  pnlBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: "rgba(16, 185, 129, 0.15)",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  pnlText: {
    fontSize: 10,
    fontWeight: "800",
    color: "#34D399",
  },
  costText: {
    fontSize: 10,
    color: "#64748B",
  },
  weightsStack: {
    gap: 6,
  },
  weightPill: {
    backgroundColor: "rgba(234, 179, 8, 0.15)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(234, 179, 8, 0.3)",
  },
  goldWeightText: {
    fontSize: 11,
    fontWeight: "800",
    color: "#FACC15",
  },
  silverPill: {
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    borderColor: "rgba(255, 255, 255, 0.2)",
  },
  silverWeightText: {
    fontSize: 11,
    fontWeight: "800",
    color: "#E2E8F0",
  },
  goalSection: {
    backgroundColor: "#0D131F",
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.05)",
    gap: 6,
  },
  goalHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  goalLabel: {
    fontSize: 10,
    fontWeight: "800",
    color: "#64748B",
    letterSpacing: 0.5,
  },
  goalPct: {
    fontSize: 11,
    fontWeight: "900",
    color: "#FACC15",
  },
  goalTrack: {
    height: 8,
    backgroundColor: "rgba(255, 255, 255, 0.06)",
    borderRadius: 4,
    overflow: "hidden",
  },
  goalFill: {
    height: "100%",
    backgroundColor: "#EAB308",
    borderRadius: 4,
  },
  goalSub: {
    fontSize: 10,
    color: "#94A3B8",
  },
  holdingsSection: {
    gap: 8,
  },
  sectionHeader: {
    fontSize: 10,
    fontWeight: "800",
    color: "#64748B",
    letterSpacing: 0.5,
  },
  holdingsRow: {
    gap: 8,
  },
  holdingChip: {
    backgroundColor: "rgba(255, 255, 255, 0.04)",
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    width: 140,
    gap: 3,
  },
  chipTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  holdingName: {
    fontSize: 11,
    fontWeight: "700",
    color: "#E2E8F0",
    flex: 1,
  },
  holdingWeight: {
    fontSize: 11,
    fontWeight: "900",
    color: "#FACC15",
  },
  holdingValue: {
    fontSize: 13,
    fontWeight: "900",
    color: "#FFFFFF",
  },
  holdingVault: {
    fontSize: 9,
    color: "#64748B",
  },
});

