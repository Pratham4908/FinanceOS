import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/constants/theme";
import { calculateSwpRetirementPlan } from "@/lib/swpRetirementEngine";

export const SwpRetirementCard: React.FC = () => {
  const { colors } = useTheme();

  const [corpus, setCorpus] = useState("10000000"); // 1 Cr
  const [monthlyWithdrawal, setMonthlyWithdrawal] = useState("60000");
  const [tenureYears, setTenureYears] = useState("15");

  const report = calculateSwpRetirementPlan({
    initialCorpusInr: Number(corpus) || 10000000,
    monthlyWithdrawalInr: Number(monthlyWithdrawal) || 60000,
    expectedAnnualReturnPct: 10.0,
    tenureYears: Number(tenureYears) || 15,
    taxSlabRatePct: 30,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.titleWithIcon}>
          <View style={[styles.iconBadge, { backgroundColor: "#10B98122" }]}>
            <Ionicons name="cash" size={18} color="#10B981" />
          </View>
          <View>
            <Text style={[styles.title, { color: colors.text }]}>Mutual Fund SWP Retirement</Text>
            <Text style={[styles.subtitle, { color: colors.secondary }]}>
              Tax-Efficient Monthly Pension vs Bank FD
            </Text>
          </View>
        </View>
        <View style={[styles.badge, { backgroundColor: "#10B98122" }]}>
          <Text style={[styles.badgeText, { color: "#10B981" }]}>
            {report.isCorpusSustainable ? "PERPETUAL FLOW" : "DEPLETING"}
          </Text>
        </View>
      </View>

      {/* Inputs */}
      <View style={styles.inputsRow}>
        <View style={styles.inputCol}>
          <Text style={[styles.inputLabel, { color: colors.secondary }]}>Corpus (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={corpus}
            onChangeText={setCorpus}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={[styles.inputLabel, { color: colors.secondary }]}>Monthly SWP (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={monthlyWithdrawal}
            onChangeText={setMonthlyWithdrawal}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={[styles.inputLabel, { color: colors.secondary }]}>Years</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={tenureYears}
            onChangeText={setTenureYears}
            keyboardType="numeric"
          />
        </View>
      </View>

      {/* Metrics Row */}
      <View style={[styles.metricsContainer, { backgroundColor: colors.background }]}>
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.secondary }]}>Total Paid Out</Text>
          <Text style={[styles.metricValue, { color: colors.text }]}>
            ₹{(report.totalWithdrawnInr / 100000).toFixed(1)}L
          </Text>
        </View>
        <View style={styles.metricDivider} />
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.secondary }]}>Final Corpus</Text>
          <Text style={[styles.metricValue, { color: "#10B981" }]}>
            ₹{(report.finalRemainingCorpusInr / 100000).toFixed(1)}L
          </Text>
        </View>
        <View style={styles.metricDivider} />
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.secondary }]}>Tax Saved vs FD</Text>
          <Text style={[styles.metricValue, { color: "#3B82F6" }]}>
            ₹{(report.netTaxSavedViaSwpInr / 100000).toFixed(1)}L
          </Text>
        </View>
      </View>

      {/* Insight */}
      <View style={[styles.insightBox, { backgroundColor: "#10B98115" }]}>
        <Ionicons name="shield-checkmark" size={14} color="#10B981" />
        <Text style={[styles.insightText, { color: colors.text }]}>
          SWP payouts only trigger tax on the small capital gain fraction (at 12.5% with ₹1.25L exemption), preserving your corpus!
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
    fontSize: 12,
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
export default SwpRetirementCard;

