import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Switch } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/constants/theme";
import { calculateBankLockerInsuranceGap } from "@/lib/bankLockerInsuranceGap";

export const BankLockerInsuranceCard: React.FC = () => {
  const { colors } = useTheme();

  const [annualRent, setAnnualRent] = useState("3500");
  const [valuables, setValuables] = useState("2500000"); // 25 Lakhs
  const [hasPrivateInsurance, setHasPrivateInsurance] = useState(false);

  const report = calculateBankLockerInsuranceGap({
    annualLockerRentInr: Number(annualRent) || 3500,
    estimatedValuablesInsideLockerInr: Number(valuables) || 2500000,
    hasStandaloneValuableInsurance: hasPrivateInsurance,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.titleWithIcon}>
          <View style={[styles.iconBadge, { backgroundColor: "#EF444422" }]}>
            <Ionicons name="lock-closed" size={18} color="#EF4444" />
          </View>
          <View>
            <Text style={[styles.title, { color: colors.text }]}>Bank Locker 100x Liability Gap</Text>
            <Text style={[styles.subtitle, { color: colors.secondary }]}>
              RBI Master Circular • Uninsured Jewelry Risk
            </Text>
          </View>
        </View>
        <View
          style={[
            styles.badge,
            {
              backgroundColor:
                report.insuranceShortfallStatus === "Critical Unprotected Gap"
                  ? "#EF444422"
                  : "#10B98122",
            },
          ]}
        >
          <Text
            style={[
              styles.badgeText,
              {
                color:
                  report.insuranceShortfallStatus === "Critical Unprotected Gap"
                    ? "#EF4444"
                    : "#10B981",
              },
            ]}
          >
            {report.insuranceShortfallStatus === "Critical Unprotected Gap"
              ? "GAP ALERT"
              : "INSURED"}
          </Text>
        </View>
      </View>

      {/* Inputs */}
      <View style={styles.inputsRow}>
        <View style={styles.inputCol}>
          <Text style={[styles.inputLabel, { color: colors.secondary }]}>Locker Rent (₹/yr)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={annualRent}
            onChangeText={setAnnualRent}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={[styles.inputLabel, { color: colors.secondary }]}>Gold / Valuables (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={valuables}
            onChangeText={setValuables}
            keyboardType="numeric"
          />
        </View>
      </View>

      {/* Private insurance switch */}
      <View style={styles.switchRow}>
        <Text style={[styles.switchLabel, { color: colors.secondary }]}>
          Private Jewelry Policy Active
        </Text>
        <Switch
          value={hasPrivateInsurance}
          onValueChange={setHasPrivateInsurance}
          trackColor={{ false: "#767577", true: "#10B981" }}
        />
      </View>

      {/* Metrics Row */}
      <View style={[styles.metricsContainer, { backgroundColor: colors.background }]}>
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.secondary }]}>RBI Bank Liability</Text>
          <Text style={[styles.metricValue, { color: colors.text }]}>
            ₹{(report.rbiStatutoryBankLiabilityCapInr / 100000).toFixed(1)}L (100x)
          </Text>
        </View>
        <View style={styles.metricDivider} />
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.secondary }]}>Uncovered Gap</Text>
          <Text
            style={[
              styles.metricValue,
              {
                color: report.uncoveredRiskGapInr > 0 ? "#EF4444" : "#10B981",
                fontWeight: "800",
              },
            ]}
          >
            ₹{(report.uncoveredRiskGapInr / 100000).toFixed(1)}L
          </Text>
        </View>
        <View style={styles.metricDivider} />
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.secondary }]}>Coverage</Text>
          <Text style={[styles.metricValue, { color: report.uncoveredRiskGapInr > 0 ? "#EF4444" : "#10B981" }]}>
            {report.coverageRatioPct}%
          </Text>
        </View>
      </View>

      {/* Remedy advice */}
      <View
        style={[
          styles.noteBox,
          {
            backgroundColor:
              report.uncoveredRiskGapInr > 0 ? "#EF444415" : "#10B98115",
          },
        ]}
      >
        <Ionicons
          name={report.uncoveredRiskGapInr > 0 ? "warning" : "shield-checkmark"}
          size={14}
          color={report.uncoveredRiskGapInr > 0 ? "#EF4444" : "#10B981"}
        />
        <Text style={[styles.noteText, { color: colors.text }]}>
          {report.remedyAction}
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
  switchRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  switchLabel: {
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
export default BankLockerInsuranceCard;

