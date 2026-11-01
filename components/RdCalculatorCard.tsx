import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Switch } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/constants/theme";
import { calculateRdMaturity } from "@/lib/rdCalculator";

export const RdCalculatorCard: React.FC = () => {
  const { colors } = useTheme();

  const [monthlyDeposit, setMonthlyDeposit] = useState("10000");
  const [tenureMonths, setTenureMonths] = useState("24");
  const [interestRate, setInterestRate] = useState("7.1");
  const [isSenior, setIsSenior] = useState(false);

  const report = calculateRdMaturity({
    monthlyInstallmentInr: Number(monthlyDeposit) || 10000,
    tenureMonths: Number(tenureMonths) || 24,
    annualInterestRatePct: Number(interestRate) || 7.1,
    isSeniorCitizen: isSenior,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.titleWithIcon}>
          <View style={[styles.iconBadge, { backgroundColor: "#3B82F622" }]}>
            <Ionicons name="repeat" size={18} color="#3B82F6" />
          </View>
          <View>
            <Text style={[styles.title, { color: colors.text }]}>Recurring Deposit (RD)</Text>
            <Text style={[styles.subtitle, { color: colors.secondary }]}>
              Quarterly Compounding • TDS Forecaster
            </Text>
          </View>
        </View>
        <View style={[styles.badge, { backgroundColor: "#3B82F622" }]}>
          <Text style={[styles.badgeText, { color: "#3B82F6" }]}>
            {report.tenureMonths} MONTHS
          </Text>
        </View>
      </View>

      {/* Input Row */}
      <View style={styles.inputsRow}>
        <View style={styles.inputCol}>
          <Text style={[styles.inputLabel, { color: colors.secondary }]}>Monthly (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={monthlyDeposit}
            onChangeText={setMonthlyDeposit}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={[styles.inputLabel, { color: colors.secondary }]}>Rate (%)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={interestRate}
            onChangeText={setInterestRate}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={[styles.inputLabel, { color: colors.secondary }]}>Tenure (Mo)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={tenureMonths}
            onChangeText={setTenureMonths}
            keyboardType="numeric"
          />
        </View>
      </View>

      {/* Senior Citizen Toggle */}
      <View style={styles.toggleRow}>
        <Text style={[styles.toggleLabel, { color: colors.secondary }]}>Senior Citizen (Age 60+)</Text>
        <Switch
          value={isSenior}
          onValueChange={setIsSenior}
          trackColor={{ false: "#767577", true: "#3B82F6" }}
        />
      </View>

      {/* Metrics Row */}
      <View style={[styles.metricsContainer, { backgroundColor: colors.background }]}>
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.secondary }]}>Total Deposit</Text>
          <Text style={[styles.metricValue, { color: colors.text }]}>
            ₹{report.totalDepositInr.toLocaleString("en-IN")}
          </Text>
        </View>
        <View style={styles.metricDivider} />
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.secondary }]}>Total Interest</Text>
          <Text style={[styles.metricValue, { color: "#10B981" }]}>
            +₹{report.totalInterestEarnedInr.toLocaleString("en-IN")}
          </Text>
        </View>
        <View style={styles.metricDivider} />
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.secondary }]}>Maturity</Text>
          <Text style={[styles.metricValue, { color: "#3B82F6" }]}>
            ₹{report.maturityAmountInr.toLocaleString("en-IN")}
          </Text>
        </View>
      </View>

      {/* TDS Status */}
      <View
        style={[
          styles.tdsBanner,
          {
            backgroundColor: report.isTdsApplicable ? "#EF444415" : "#10B98115",
          },
        ]}
      >
        <Ionicons
          name={report.isTdsApplicable ? "alert-circle" : "shield-checkmark"}
          size={14}
          color={report.isTdsApplicable ? "#EF4444" : "#10B981"}
        />
        <Text style={[styles.tdsText, { color: colors.text }]}>
          {report.isTdsApplicable
            ? `Sec 194A TDS applies! ₹${report.estimatedTdsInr.toLocaleString("en-IN")} will be deducted unless Form 15G/15H is submitted.`
            : `Interest is within ₹${report.tdsDeductionThresholdInr.toLocaleString("en-IN")} limit. Zero TDS will be deducted by the bank.`}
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
    fontSize: 16,
    fontWeight: "700",
  },
  subtitle: {
    fontSize: 12,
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
    marginBottom: 10,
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
  toggleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  toggleLabel: {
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
  tdsBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    padding: 8,
    borderRadius: 8,
  },
  tdsText: {
    fontSize: 11,
    flex: 1,
  },
});
export default RdCalculatorCard;

