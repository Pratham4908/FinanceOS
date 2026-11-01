import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/constants/theme";
import { calculateFnoTurnover } from "@/lib/fnoTaxTurnover";

export const FnoTaxAuditCard: React.FC = () => {
  const { colors } = useTheme();

  const [futuresPnl, setFuturesPnl] = useState("120000");
  const [optionsPnl, setOptionsPnl] = useState("80000");
  const [optionsPremium, setOptionsPremium] = useState("150000");

  const report = calculateFnoTurnover({
    trades: [
      {
        id: "1",
        instrumentType: "futures",
        realizedProfitOrLossInr: Number(futuresPnl) || 0,
      },
      {
        id: "2",
        instrumentType: "options",
        realizedProfitOrLossInr: Number(optionsPnl) || 0,
        sellPremiumReceivedInr: Number(optionsPremium) || 0,
      },
    ],
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.titleWithIcon}>
          <View style={[styles.iconBadge, { backgroundColor: "#6366F122" }]}>
            <Ionicons name="analytics" size={18} color="#6366F1" />
          </View>
          <View>
            <Text style={[styles.title, { color: colors.text }]}>F&O Turnover & Sec 44AB Audit</Text>
            <Text style={[styles.subtitle, { color: colors.secondary }]}>
              ICAI Turnover Formula • ₹10 Cr Digital Audit Cap
            </Text>
          </View>
        </View>
        <View
          style={[
            styles.badge,
            {
              backgroundColor: report.isSection44AbTaxAuditMandatory
                ? "#EF444422"
                : "#10B98122",
            },
          ]}
        >
          <Text
            style={[
              styles.badgeText,
              {
                color: report.isSection44AbTaxAuditMandatory ? "#EF4444" : "#10B981",
              },
            ]}
          >
            {report.isSection44AbTaxAuditMandatory ? "AUDIT REQ" : "NO AUDIT"}
          </Text>
        </View>
      </View>

      {/* Inputs */}
      <View style={styles.inputsRow}>
        <View style={styles.inputCol}>
          <Text style={[styles.inputLabel, { color: colors.secondary }]}>Fut PnL (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={futuresPnl}
            onChangeText={setFuturesPnl}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={[styles.inputLabel, { color: colors.secondary }]}>Opt PnL (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={optionsPnl}
            onChangeText={setOptionsPnl}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={[styles.inputLabel, { color: colors.secondary }]}>Opt Premium (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={optionsPremium}
            onChangeText={setOptionsPremium}
            keyboardType="numeric"
          />
        </View>
      </View>

      {/* Metrics Row */}
      <View style={[styles.metricsContainer, { backgroundColor: colors.background }]}>
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.secondary }]}>Statutory Turnover</Text>
          <Text style={[styles.metricValue, { color: "#6366F1" }]}>
            ₹{report.totalStatutoryTurnoverInr.toLocaleString("en-IN")}
          </Text>
        </View>
        <View style={styles.metricDivider} />
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.secondary }]}>Net Trading PnL</Text>
          <Text
            style={[
              styles.metricValue,
              { color: report.netRealizedTradingIncomeInr >= 0 ? "#10B981" : "#EF4444" },
            ]}
          >
            ₹{report.netRealizedTradingIncomeInr.toLocaleString("en-IN")}
          </Text>
        </View>
        <View style={styles.metricDivider} />
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.secondary }]}>Loss Carry Fwd</Text>
          <Text style={[styles.metricValue, { color: colors.text }]}>
            8 Years
          </Text>
        </View>
      </View>

      {/* Advice */}
      <View style={[styles.noteBox, { backgroundColor: "#6366F115" }]}>
        <Ionicons name="information-circle" size={14} color="#6366F1" />
        <Text style={[styles.noteText, { color: colors.text }]}>
          {report.complianceVerdict}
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
  noteBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    padding: 8,
    borderRadius: 8,
  },
  noteText: {
    fontSize: 11,
    flex: 1,
  },
});
export default FnoTaxAuditCard;

