import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/constants/theme";
import { compareCorporateVsBankFd } from "@/lib/corporateFdRadar";

export const CorporateFdCard: React.FC = () => {
  const { colors } = useTheme();

  const [deposit, setDeposit] = useState("500000");
  const [corpRate, setCorpRate] = useState("8.5");
  const [bankRate, setBankRate] = useState("7.1");

  const report = compareCorporateVsBankFd({
    depositAmountInr: Number(deposit) || 500000,
    corporateFdRatePct: Number(corpRate) || 8.5,
    bankFdRatePct: Number(bankRate) || 7.1,
    tenureYears: 3,
    creditRating: "AAA",
    investorTaxSlabRatePct: 30,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.titleWithIcon}>
          <View style={[styles.iconBadge, { backgroundColor: "#F59E0B22" }]}>
            <Ionicons name="business" size={18} color="#F59E0B" />
          </View>
          <View>
            <Text style={[styles.title, { color: colors.text }]}>Corporate FD vs Bank FD Spread</Text>
            <Text style={[styles.subtitle, { color: colors.secondary }]}>
              AAA Yield Premium vs DICGC Insurance Absence
            </Text>
          </View>
        </View>
        <View style={[styles.badge, { backgroundColor: "#10B98122" }]}>
          <Text style={[styles.badgeText, { color: "#10B981" }]}>
            +₹{report.postTaxSpreadInr.toLocaleString("en-IN")} SPREAD
          </Text>
        </View>
      </View>

      {/* Inputs */}
      <View style={styles.inputsRow}>
        <View style={styles.inputCol}>
          <Text style={[styles.inputLabel, { color: colors.secondary }]}>Deposit (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={deposit}
            onChangeText={setDeposit}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={[styles.inputLabel, { color: colors.secondary }]}>Corp Rate (%)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={corpRate}
            onChangeText={setCorpRate}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={[styles.inputLabel, { color: colors.secondary }]}>Bank Rate (%)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={bankRate}
            onChangeText={setBankRate}
            keyboardType="numeric"
          />
        </View>
      </View>

      {/* Metrics Row */}
      <View style={[styles.metricsContainer, { backgroundColor: colors.background }]}>
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.secondary }]}>Bank FD (3-Yr)</Text>
          <Text style={[styles.metricValue, { color: colors.text }]}>
            ₹{report.postTaxBankInterestInr.toLocaleString("en-IN")}
          </Text>
          <Text style={[styles.metricSub, { color: "#10B981" }]}>₹5L DICGC Covered</Text>
        </View>
        <View style={styles.metricDivider} />
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.secondary }]}>Corp FD (3-Yr)</Text>
          <Text style={[styles.metricValue, { color: "#F59E0B" }]}>
            ₹{report.postTaxCorporateInterestInr.toLocaleString("en-IN")}
          </Text>
          <Text style={[styles.metricSub, { color: "#EF4444" }]}>No DICGC Cover</Text>
        </View>
      </View>

      {/* Warning */}
      <View style={[styles.warningBox, { backgroundColor: "#F59E0B15" }]}>
        <Ionicons name="shield" size={14} color="#F59E0B" />
        <Text style={[styles.warningText, { color: colors.text }]}>
          {report.creditRiskVerdict}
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
  metricSub: {
    fontSize: 10,
    fontWeight: "600",
    marginTop: 2,
  },
  metricDivider: {
    width: 1,
    height: 28,
    backgroundColor: "#e2e8f022",
  },
  warningBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    padding: 8,
    borderRadius: 8,
  },
  warningText: {
    fontSize: 11,
    flex: 1,
  },
});
export default CorporateFdCard;

