import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/constants/theme";
import { calculateSection54ecBonds } from "@/lib/section54ecBonds";

export const Section54ecBondsCard: React.FC = () => {
  const { colors } = useTheme();

  const [realEstateLtcg, setRealEstateLtcg] = useState("5000000");
  const [monthsSinceSale, setMonthsSinceSale] = useState("4");

  const report = calculateSection54ecBonds({
    realEstateLtcgInr: Number(realEstateLtcg) || 5000000,
    bondInvestmentAmountInr: Number(realEstateLtcg) || 5000000,
    monthsSincePropertySale: Number(monthsSinceSale) || 4,
    alternativeEquityMfCagrPct: 12.0,
    taxSlabRatePct: 30,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.titleWithIcon}>
          <View style={[styles.iconBadge, { backgroundColor: "#6366F122" }]}>
            <Ionicons name="shield" size={18} color="#6366F1" />
          </View>
          <View>
            <Text style={[styles.title, { color: colors.text }]}>Section 54EC Capital Gain Bonds</Text>
            <Text style={[styles.subtitle, { color: colors.secondary }]}>
              REC / PFC / NHAI • 5-Year AAA Sovereign
            </Text>
          </View>
        </View>
        <View
          style={[
            styles.badge,
            { backgroundColor: report.isEligibleWithin6Months ? "#10B98122" : "#EF444422" },
          ]}
        >
          <Text
            style={[
              styles.badgeText,
              { color: report.isEligibleWithin6Months ? "#10B981" : "#EF4444" },
            ]}
          >
            {report.isEligibleWithin6Months ? "ELIGIBLE (<=6 MO)" : "EXPIRED"}
          </Text>
        </View>
      </View>

      {/* Inputs */}
      <View style={styles.inputsRow}>
        <View style={styles.inputCol}>
          <Text style={[styles.inputLabel, { color: colors.secondary }]}>Property LTCG (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={realEstateLtcg}
            onChangeText={setRealEstateLtcg}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={[styles.inputLabel, { color: colors.secondary }]}>Months Since Sale</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={monthsSinceSale}
            onChangeText={setMonthsSinceSale}
            keyboardType="numeric"
          />
        </View>
      </View>

      {/* Comparison Grid */}
      <View style={[styles.metricsContainer, { backgroundColor: colors.background }]}>
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.secondary }]}>Tax Saved Today</Text>
          <Text style={[styles.metricValue, { color: "#10B981" }]}>
            ₹{(report.immediateTaxSavedAt12_5PctInr / 100000).toFixed(2)}L
          </Text>
        </View>
        <View style={styles.metricDivider} />
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.secondary }]}>5-Yr Bond Total</Text>
          <Text style={[styles.metricValue, { color: "#6366F1" }]}>
            ₹{(report.totalBondMaturityPlusInterestInr / 100000).toFixed(2)}L
          </Text>
        </View>
        <View style={styles.metricDivider} />
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.secondary }]}>12% Equity Alt</Text>
          <Text style={[styles.metricValue, { color: "#F59E0B" }]}>
            ₹{(report.alternativeMfAfterTaxWealthInr / 100000).toFixed(2)}L
          </Text>
        </View>
      </View>

      {/* Opportunity Insight */}
      <View style={[styles.insightBox, { backgroundColor: "#6366F115" }]}>
        <Ionicons name="bulb" size={14} color="#6366F1" />
        <Text style={[styles.insightText, { color: colors.text }]}>
          {report.recommendation}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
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
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 15,
    fontWeight: "700",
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
    fontSize: 11,
    fontWeight: "700",
  },
  inputsRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 12,
  },
  inputCol: {
    flex: 1,
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: "600",
    marginBottom: 4,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 13,
    fontWeight: "600",
  },
  metricsContainer: {
    flexDirection: "row",
    borderRadius: 12,
    padding: 12,
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  metricItem: {
    flex: 1,
    alignItems: "center",
  },
  metricLabel: {
    fontSize: 10,
    fontWeight: "600",
    marginBottom: 2,
  },
  metricValue: {
    fontSize: 14,
    fontWeight: "700",
  },
  metricDivider: {
    width: 1,
    height: 24,
    backgroundColor: "#e2e8f022",
  },
  insightBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    padding: 8,
    borderRadius: 8,
  },
  insightText: {
    fontSize: 11,
    flex: 1,
  },
});
export default Section54ecBondsCard;

