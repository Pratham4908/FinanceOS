import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/constants/theme";
import { evaluateCreditScoreHealth } from "@/lib/creditScoreHealth";

export const CreditScoreHealthCard: React.FC = () => {
  const { colors } = useTheme();

  const [totalLimit, setTotalLimit] = useState("500000");
  const [spent, setSpent] = useState("110000"); // 22% CUR

  const report = evaluateCreditScoreHealth({
    totalCreditLimitInr: Number(totalLimit) || 500000,
    totalCurrentOutstandingInr: Number(spent) || 110000,
    onTimePaymentPercentage: 100,
    creditAgeYears: 5.5,
    numberOfHardInquiriesPast12Months: 1,
    hasMixedCredit: true,
  });

  const getStatusColor = () => {
    switch (report.scoreHealthStatus) {
      case "Elite":
        return "#10B981";
      case "Good":
        return "#3B82F6";
      case "Needs Attention":
        return "#F59E0B";
      default:
        return "#EF4444";
    }
  };

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.titleWithIcon}>
          <View style={[styles.iconBadge, { backgroundColor: `${getStatusColor()}22` }]}>
            <Ionicons name="speedometer" size={18} color={getStatusColor()} />
          </View>
          <View>
            <Text style={[styles.title, { color: colors.text }]}>Credit Score Health & CUR</Text>
            <Text style={[styles.subtitle, { color: colors.secondary }]}>
              Utilization Sentinel • CIBIL Simulator
            </Text>
          </View>
        </View>
        <View style={[styles.badge, { backgroundColor: `${getStatusColor()}22` }]}>
          <Text style={[styles.badgeText, { color: getStatusColor() }]}>
            {report.scoreHealthStatus.toUpperCase()} ({report.estimatedCibilScoreRange})
          </Text>
        </View>
      </View>

      {/* Inputs */}
      <View style={styles.inputsRow}>
        <View style={styles.inputCol}>
          <Text style={[styles.inputLabel, { color: colors.secondary }]}>Total Limit (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={totalLimit}
            onChangeText={setTotalLimit}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={[styles.inputLabel, { color: colors.secondary }]}>Current Bill (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={spent}
            onChangeText={setSpent}
            keyboardType="numeric"
          />
        </View>
      </View>

      {/* Utilization Bar */}
      <View style={[styles.metricsContainer, { backgroundColor: colors.background }]}>
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.secondary }]}>Credit Utilization</Text>
          <Text style={[styles.metricValue, { color: getStatusColor() }]}>
            {report.creditUtilizationRatioPct}%
          </Text>
        </View>
        <View style={styles.metricDivider} />
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.secondary }]}>Safe 30% Ceiling</Text>
          <Text style={[styles.metricValue, { color: "#10B981" }]}>
            ₹{report.maxRecommendedCardSpendInr.toLocaleString("en-IN")}
          </Text>
        </View>
        <View style={styles.metricDivider} />
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.secondary }]}>Rating</Text>
          <Text style={[styles.metricValue, { color: colors.text }]}>
            {report.utilizationRating.split(" ")[0]}
          </Text>
        </View>
      </View>

      {/* Insights */}
      <View style={[styles.insightBox, { backgroundColor: `${getStatusColor()}15` }]}>
        <Ionicons name="information-circle" size={14} color={getStatusColor()} />
        <Text style={[styles.insightText, { color: colors.text }]}>
          {report.actionableInsights[0]}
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
export default CreditScoreHealthCard;

