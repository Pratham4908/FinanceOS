import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/constants/theme";
import { calculateEvSection80eeb } from "@/lib/evSection80eeb";

export const EvSection80eebCard: React.FC = () => {
  const { colors } = useTheme();

  const [interestPaid, setInterestPaid] = useState("95000");
  const [tenureYears, setTenureYears] = useState("5");

  const report = calculateEvSection80eeb({
    loanSanctionDate: "2022-09-15",
    annualInterestPaidInr: Number(interestPaid) || 95000,
    loanTenureYears: Number(tenureYears) || 5,
    taxSlabRatePct: 30,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.titleWithIcon}>
          <View style={[styles.iconBadge, { backgroundColor: "#10B98122" }]}>
            <Ionicons name="flash" size={18} color="#10B981" />
          </View>
          <View>
            <Text style={[styles.title, { color: colors.text }]}>EV Loan Sec 80EEB Tax Shield</Text>
            <Text style={[styles.subtitle, { color: colors.secondary }]}>
              Up to ₹1.5L Annual Loan Interest Deduction
            </Text>
          </View>
        </View>
        <View style={[styles.badge, { backgroundColor: "#10B98122" }]}>
          <Text style={[styles.badgeText, { color: "#10B981" }]}>
            ₹1.5L SHIELD
          </Text>
        </View>
      </View>

      {/* Inputs */}
      <View style={styles.inputsRow}>
        <View style={styles.inputCol}>
          <Text style={[styles.inputLabel, { color: colors.secondary }]}>Annual Interest (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={interestPaid}
            onChangeText={setInterestPaid}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={[styles.inputLabel, { color: colors.secondary }]}>Loan Tenure (Yrs)</Text>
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
          <Text style={[styles.metricLabel, { color: colors.secondary }]}>Claimed / Yr</Text>
          <Text style={[styles.metricValue, { color: colors.text }]}>
            ₹{report.annualInterestClaimedInr.toLocaleString("en-IN")}
          </Text>
        </View>
        <View style={styles.metricDivider} />
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.secondary }]}>Tax Saved / Yr</Text>
          <Text style={[styles.metricValue, { color: "#10B981" }]}>
            ₹{report.annualTaxSavedInr.toLocaleString("en-IN")}
          </Text>
        </View>
        <View style={styles.metricDivider} />
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.secondary }]}>Total Loan Savings</Text>
          <Text style={[styles.metricValue, { color: "#3B82F6", fontWeight: "800" }]}>
            ₹{report.totalCareerTaxSavedInr.toLocaleString("en-IN")}
          </Text>
        </View>
      </View>

      {/* Compliance Note */}
      <View style={[styles.noteBox, { backgroundColor: "#10B98115" }]}>
        <Ionicons name="checkmark-circle" size={14} color="#10B981" />
        <Text style={[styles.noteText, { color: colors.text }]}>
          {report.complianceNotice}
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
export default EvSection80eebCard;

