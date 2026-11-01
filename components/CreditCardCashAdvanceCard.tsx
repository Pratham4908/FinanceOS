import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/constants/theme";
import { calculateCreditCardCashAdvance } from "@/lib/creditCardCashAdvance";

export const CreditCardCashAdvanceCard: React.FC = () => {
  const { colors } = useTheme();

  const [amount, setAmount] = useState("20000");
  const [days, setDays] = useState("30");

  const report = calculateCreditCardCashAdvance({
    withdrawalAmountInr: Number(amount) || 20000,
    daysUntilRepayment: Number(days) || 30,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: "#EF4444" }]}>
      <View style={styles.headerRow}>
        <View style={styles.titleWithIcon}>
          <View style={[styles.iconBadge, { backgroundColor: "#EF444422" }]}>
            <Ionicons name="warning" size={18} color="#EF4444" />
          </View>
          <View>
            <Text style={[styles.title, { color: colors.text }]}>Card ATM Cash Advance Trap</Text>
            <Text style={[styles.subtitle, { color: colors.secondary }]}>
              Zero Grace Period • 45% APR + 18% GST
            </Text>
          </View>
        </View>
        <View style={[styles.badge, { backgroundColor: "#EF444422" }]}>
          <Text style={[styles.badgeText, { color: "#EF4444" }]}>
            {report.effectiveAnnualPercentageRatePct}% APR
          </Text>
        </View>
      </View>

      {/* Inputs */}
      <View style={styles.inputsRow}>
        <View style={styles.inputCol}>
          <Text style={[styles.inputLabel, { color: colors.secondary }]}>Cash Withdrawn (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={amount}
            onChangeText={setAmount}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={[styles.inputLabel, { color: colors.secondary }]}>Days Till Payment</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={days}
            onChangeText={setDays}
            keyboardType="numeric"
          />
        </View>
      </View>

      {/* Cost Grid */}
      <View style={[styles.metricsContainer, { backgroundColor: colors.background }]}>
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.secondary }]}>Upfront Fee + GST</Text>
          <Text style={[styles.metricValue, { color: "#EF4444" }]}>
            ₹{(report.cashAdvanceFeeInr + report.gstOnFeeInr).toLocaleString("en-IN")}
          </Text>
        </View>
        <View style={styles.metricDivider} />
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.secondary }]}>Interest + GST</Text>
          <Text style={[styles.metricValue, { color: "#EF4444" }]}>
            ₹{(report.accumulatedDailyInterestInr + report.gstOnInterestInr).toLocaleString("en-IN")}
          </Text>
        </View>
        <View style={styles.metricDivider} />
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.secondary }]}>Total Charges</Text>
          <Text style={[styles.metricValue, { color: "#EF4444", fontWeight: "800" }]}>
            ₹{report.totalFinanceChargesAndFeesInr.toLocaleString("en-IN")}
          </Text>
        </View>
      </View>

      {/* Alternative comparison banner */}
      <View style={[styles.alertBox, { backgroundColor: "#EF444415" }]}>
        <Ionicons name="flame" size={16} color="#EF4444" />
        <Text style={[styles.alertText, { color: colors.text }]}>
          You throw away ₹{report.wastedExcessCostInr.toLocaleString("en-IN")} compared to taking a bank overdraft or UPI transfer!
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
    fontSize: 13,
    fontWeight: "700",
  },
  metricDivider: {
    width: 1,
    height: 24,
    backgroundColor: "#e2e8f022",
  },
  alertBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 10,
    borderRadius: 10,
  },
  alertText: {
    fontSize: 11,
    flex: 1,
  },
});
export default CreditCardCashAdvanceCard;

