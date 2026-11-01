import React from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/constants/theme";
import { evaluateFinancialMastery } from "@/lib/financialMasteryEngine";

export const FinancialMasteryDashboardCard: React.FC = () => {
  const { colors } = useTheme();

  const report = evaluateFinancialMastery({
    totalLiquidAssetsInr: 650000,
    totalMonthlyExpensesInr: 55000,
    totalDebtInr: 250000,
    monthlySavingsInr: 60000,
    monthlyIncomeInr: 140000,
    lifeInsuranceCoverInr: 20000000,
    healthInsuranceCoverInr: 2500000,
    hasNpsOrRetirementPlan: true,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: "#10B981" }]}>
      <View style={styles.headerRow}>
        <View style={styles.titleWithIcon}>
          <View style={[styles.iconBadge, { backgroundColor: "#10B98122" }]}>
            <Ionicons name="diamond" size={20} color="#10B981" />
          </View>
          <View>
            <Text style={[styles.title, { color: colors.text }]}>Financial Freedom Mastery</Text>
            <Text style={[styles.subtitle, { color: colors.secondary }]}>
              101 Features Landmark Achievement Matrix
            </Text>
          </View>
        </View>
        <View style={[styles.badge, { backgroundColor: "#10B981" }]}>
          <Text style={styles.badgeText}>#101 MILESTONE</Text>
        </View>
      </View>

      {/* Freedom Score Hero */}
      <View style={[styles.scoreHero, { backgroundColor: colors.background }]}>
        <View style={styles.scoreLeft}>
          <Text style={[styles.scoreNumber, { color: "#10B981" }]}>
            {report.overallFreedomScore}
          </Text>
          <Text style={[styles.scoreScale, { color: colors.secondary }]}>/ 100</Text>
        </View>
        <View style={styles.scoreRight}>
          <Text style={[styles.tierTitle, { color: colors.text }]}>
            {report.masteryTier.toUpperCase()}
          </Text>
          <Text style={[styles.tierSub, { color: colors.secondary }]}>
            {report.emergencyRunwayMonths} Mo Runway • {report.savingsRatePct}% Savings Rate
          </Text>
        </View>
      </View>

      {/* 4 Pillars Grid */}
      <View style={styles.pillarsGrid}>
        <View style={[styles.pillarCard, { backgroundColor: colors.background }]}>
          <Text style={[styles.pillarLabel, { color: colors.secondary }]}>Liquidity</Text>
          <Text style={[styles.pillarVal, { color: "#3B82F6" }]}>
            {report.pillarRatings.liquidity}%
          </Text>
        </View>
        <View style={[styles.pillarCard, { backgroundColor: colors.background }]}>
          <Text style={[styles.pillarLabel, { color: colors.secondary }]}>Protection</Text>
          <Text style={[styles.pillarVal, { color: "#10B981" }]}>
            {report.pillarRatings.protection}%
          </Text>
        </View>
        <View style={[styles.pillarCard, { backgroundColor: colors.background }]}>
          <Text style={[styles.pillarLabel, { color: colors.secondary }]}>Compounding</Text>
          <Text style={[styles.pillarVal, { color: "#F59E0B" }]}>
            {report.pillarRatings.wealthCompounding}%
          </Text>
        </View>
        <View style={[styles.pillarCard, { backgroundColor: colors.background }]}>
          <Text style={[styles.pillarLabel, { color: colors.secondary }]}>Tax Shield</Text>
          <Text style={[styles.pillarVal, { color: "#6366F1" }]}>
            {report.pillarRatings.taxEfficiency}%
          </Text>
        </View>
      </View>

      {/* Executive Verdict */}
      <View style={[styles.verdictBox, { backgroundColor: "#10B98115" }]}>
        <Ionicons name="sparkles" size={16} color="#10B981" />
        <Text style={[styles.verdictText, { color: colors.text }]}>
          {report.executiveVerdict}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 18,
    padding: 16,
    marginBottom: 16,
    borderWidth: 2,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  titleWithIcon: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
  },
  iconBadge: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 16,
    fontWeight: "800",
  },
  subtitle: {
    fontSize: 11,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  badgeText: {
    color: "#fff",
    fontSize: 10,
    fontWeight: "800",
  },
  scoreHero: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderRadius: 12,
    marginBottom: 12,
  },
  scoreLeft: {
    flexDirection: "row",
    alignItems: "baseline",
    marginRight: 14,
  },
  scoreNumber: {
    fontSize: 32,
    fontWeight: "900",
  },
  scoreScale: {
    fontSize: 14,
    fontWeight: "600",
    marginLeft: 2,
  },
  scoreRight: {
    flex: 1,
  },
  tierTitle: {
    fontSize: 15,
    fontWeight: "800",
  },
  tierSub: {
    fontSize: 11,
    marginTop: 2,
  },
  pillarsGrid: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 10,
  },
  pillarCard: {
    flex: 1,
    padding: 8,
    borderRadius: 10,
    alignItems: "center",
  },
  pillarLabel: {
    fontSize: 10,
    fontWeight: "600",
    marginBottom: 2,
  },
  pillarVal: {
    fontSize: 13,
    fontWeight: "800",
  },
  verdictBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 10,
    borderRadius: 10,
  },
  verdictText: {
    fontSize: 11,
    flex: 1,
    lineHeight: 16,
  },
});
export default FinancialMasteryDashboardCard;

