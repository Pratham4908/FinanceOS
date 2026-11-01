import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/constants/theme";
import { auditSftTransactions } from "@/lib/sftTransactionRadar";

export const SftTransactionRadarCard: React.FC = () => {
  const { colors } = useTheme();

  const [ccCashPaid, setCcCashPaid] = useState("120000"); // 1.2L cash for card
  const [savingsCash, setSavingsCash] = useState("1200000"); // 12L cash deposit

  const report = auditSftTransactions([
    {
      id: "1",
      category: "credit_card_cash_payment",
      amountInr: Number(ccCashPaid) || 0,
      description: "Credit Card Cash Settlement",
    },
    {
      id: "2",
      category: "savings_bank_cash_deposit",
      amountInr: Number(savingsCash) || 0,
      description: "Savings Account Cash Deposits",
    },
  ]);

  const getRiskColor = () => {
    switch (report.highestRiskLevel) {
      case "High":
        return "#EF4444";
      case "Medium":
        return "#F59E0B";
      default:
        return "#10B981";
    }
  };

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: getRiskColor() }]}>
      <View style={styles.headerRow}>
        <View style={styles.titleWithIcon}>
          <View style={[styles.iconBadge, { backgroundColor: `${getRiskColor()}22` }]}>
            <Ionicons name="eye" size={18} color={getRiskColor()} />
          </View>
          <View>
            <Text style={[styles.title, { color: colors.text }]}>High-Value SFT & AIS Radar</Text>
            <Text style={[styles.subtitle, { color: colors.secondary }]}>
              Tax Department Form 61A Scrutiny Monitor
            </Text>
          </View>
        </View>
        <View style={[styles.badge, { backgroundColor: `${getRiskColor()}22` }]}>
          <Text style={[styles.badgeText, { color: getRiskColor() }]}>
            {report.highestRiskLevel.toUpperCase()} RISK
          </Text>
        </View>
      </View>

      {/* Inputs */}
      <View style={styles.inputsRow}>
        <View style={styles.inputCol}>
          <Text style={[styles.inputLabel, { color: colors.secondary }]}>CC Cash Paid (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={ccCashPaid}
            onChangeText={setCcCashPaid}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={[styles.inputLabel, { color: colors.secondary }]}>Savings Cash (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={savingsCash}
            onChangeText={setSavingsCash}
            keyboardType="numeric"
          />
        </View>
      </View>

      {/* Flagged Alerts List */}
      <View style={[styles.metricsContainer, { backgroundColor: colors.background }]}>
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.secondary }]}>Audited</Text>
          <Text style={[styles.metricValue, { color: colors.text }]}>
            {report.totalTransactionsAudited}
          </Text>
        </View>
        <View style={styles.metricDivider} />
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.secondary }]}>Flagged in SFT</Text>
          <Text style={[styles.metricValue, { color: getRiskColor(), fontWeight: "800" }]}>
            {report.flaggedSftCount} ALERTS
          </Text>
        </View>
        <View style={styles.metricDivider} />
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.secondary }]}>Status</Text>
          <Text style={[styles.metricValue, { color: getRiskColor() }]}>
            {report.flaggedSftCount > 0 ? "Reported to ITD" : "Clear"}
          </Text>
        </View>
      </View>

      {/* Advice */}
      <View style={[styles.adviceBox, { backgroundColor: `${getRiskColor()}15` }]}>
        <Ionicons name="warning" size={14} color={getRiskColor()} />
        <Text style={[styles.adviceText, { color: colors.text }]}>
          {report.aisSummaryAdvice}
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
    borderWidth: 1.5,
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
export default SftTransactionRadarCard;

