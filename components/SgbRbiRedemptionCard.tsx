import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/constants/theme";
import { evaluateSgbRbiRedemption } from "@/lib/sgbRbiRedemption";

export const SgbRbiRedemptionCard: React.FC = () => {
  const { colors } = useTheme();

  const [issuePrice, setIssuePrice] = useState("3835");
  const [spotIbja, setSpotIbja] = useState("7850");
  const [grams, setGrams] = useState("50");
  const [issueDate, setIssueDate] = useState("2019-10-30");

  const report = evaluateSgbRbiRedemption({
    seriesName: "2019-20 Series VI",
    issueDate,
    issuePricePerGramInr: Number(issuePrice) || 3835,
    currentIbjaRatePerGramInr: Number(spotIbja) || 7850,
    gramsHeld: Number(grams) || 50,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.titleWithIcon}>
          <View style={[styles.iconBadge, { backgroundColor: "#F59E0B22" }]}>
            <Ionicons name="calendar" size={18} color="#F59E0B" />
          </View>
          <View>
            <Text style={[styles.title, { color: colors.text }]}>SGB RBI Redemption Calendar</Text>
            <Text style={[styles.subtitle, { color: colors.secondary }]}>
              Years 5, 6, 7 • Section 47(viic) 100% Tax Free
            </Text>
          </View>
        </View>
        <View
          style={[
            styles.badge,
            {
              backgroundColor: report.isEligibleForRbiPrematureRedemption
                ? "#10B98122"
                : "#F59E0B22",
            },
          ]}
        >
          <Text
            style={[
              styles.badgeText,
              {
                color: report.isEligibleForRbiPrematureRedemption ? "#10B981" : "#F59E0B",
              },
            ]}
          >
            {report.isEligibleForRbiPrematureRedemption ? "WINDOW OPEN" : "LOCKED"}
          </Text>
        </View>
      </View>

      {/* Inputs */}
      <View style={styles.inputsRow}>
        <View style={styles.inputCol}>
          <Text style={[styles.inputLabel, { color: colors.secondary }]}>Issue (₹/g)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={issuePrice}
            onChangeText={setIssuePrice}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={[styles.inputLabel, { color: colors.secondary }]}>IBJA (₹/g)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={spotIbja}
            onChangeText={setSpotIbja}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={[styles.inputLabel, { color: colors.secondary }]}>Grams</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={grams}
            onChangeText={setGrams}
            keyboardType="numeric"
          />
        </View>
      </View>

      {/* Metrics Row */}
      <View style={[styles.metricsContainer, { backgroundColor: colors.background }]}>
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.secondary }]}>Redemption Value</Text>
          <Text style={[styles.metricValue, { color: colors.text }]}>
            ₹{report.totalRedemptionProceedsInr.toLocaleString("en-IN")}
          </Text>
        </View>
        <View style={styles.metricDivider} />
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.secondary }]}>Capital Gains</Text>
          <Text style={[styles.metricValue, { color: "#10B981" }]}>
            +₹{report.totalCapitalGainsInr.toLocaleString("en-IN")}
          </Text>
        </View>
        <View style={styles.metricDivider} />
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.secondary }]}>Tax Liability</Text>
          <Text style={[styles.metricValue, { color: "#10B981", fontWeight: "800" }]}>
            ₹0 TAX FREE
          </Text>
        </View>
      </View>

      {/* Timing Advice */}
      <View style={[styles.adviceBox, { backgroundColor: "#10B98115" }]}>
        <Ionicons name="checkmark-done-circle" size={14} color="#10B981" />
        <Text style={[styles.adviceText, { color: colors.text }]}>
          {report.nextRedemptionWindowText} Redeeming via RBI saves ₹{report.secondaryExchangeDiscountLossAvoidedInr.toLocaleString("en-IN")} exchange discount loss.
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
    fontSize: 13,
    fontWeight: "700",
  },
  metricDivider: {
    width: 1,
    height: 24,
    backgroundColor: "#e2e8f022",
  },
  adviceBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    padding: 8,
    borderRadius: 8,
  },
  adviceText: {
    fontSize: 11,
    flex: 1,
  },
});
export default SgbRbiRedemptionCard;

