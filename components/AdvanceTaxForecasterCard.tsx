import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Switch } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/constants/theme";
import { calculateAdvanceTax } from "@/lib/advanceTaxForecaster";

export const AdvanceTaxForecasterCard: React.FC = () => {
  const { colors } = useTheme();

  const [estTax, setEstTax] = useState("240000");
  const [tdsDeducted, setTdsDeducted] = useState("40000");
  const [taxPaid, setTaxPaid] = useState("60000");
  const [isPresumptive, setIsPresumptive] = useState(false);

  const report = calculateAdvanceTax({
    totalEstimatedTaxLiabilityInr: Number(estTax) || 240000,
    tdsAlreadyDeductedInr: Number(tdsDeducted) || 40000,
    advanceTaxPaidSoFarInr: Number(taxPaid) || 60000,
    isPresumptiveSection44ADorADA: isPresumptive,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.titleWithIcon}>
          <View style={[styles.iconBadge, { backgroundColor: "#3B82F622" }]}>
            <Ionicons name="receipt" size={18} color="#3B82F6" />
          </View>
          <View>
            <Text style={[styles.title, { color: colors.text }]}>Advance Tax & 234B/C Shield</Text>
            <Text style={[styles.subtitle, { color: colors.secondary }]}>
              Quarterly Schedule • Avoid 1% Penal Interest
            </Text>
          </View>
        </View>
        <View style={[styles.badge, { backgroundColor: "#3B82F622" }]}>
          <Text style={[styles.badgeText, { color: "#3B82F6" }]}>
            {report.isAdvanceTaxApplicable ? "APPLICABLE (>10K)" : "NOT REQ"}
          </Text>
        </View>
      </View>

      {/* Presumptive Switch */}
      <View style={styles.switchRow}>
        <Text style={[styles.switchLabel, { color: colors.secondary }]}>
          Section 44AD / 44ADA Presumptive (100% by March 15)
        </Text>
        <Switch
          value={isPresumptive}
          onValueChange={setIsPresumptive}
          trackColor={{ false: "#767577", true: "#3B82F6" }}
        />
      </View>

      {/* Inputs */}
      <View style={styles.inputsRow}>
        <View style={styles.inputCol}>
          <Text style={[styles.inputLabel, { color: colors.secondary }]}>Est. Tax (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={estTax}
            onChangeText={setEstTax}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={[styles.inputLabel, { color: colors.secondary }]}>TDS Paid (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={tdsDeducted}
            onChangeText={setTdsDeducted}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={[styles.inputLabel, { color: colors.secondary }]}>Adv. Paid (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={taxPaid}
            onChangeText={setTaxPaid}
            keyboardType="numeric"
          />
        </View>
      </View>

      {/* Schedule Grid */}
      <View style={[styles.scheduleContainer, { backgroundColor: colors.background }]}>
        {report.installments.map((inst, index) => (
          <View key={index} style={styles.scheduleItem}>
            <Text style={[styles.scheduleDate, { color: colors.secondary }]}>{inst.dueDate}</Text>
            <Text style={[styles.schedulePct, { color: "#3B82F6" }]}>{inst.cumulativeTargetPct}%</Text>
            <Text style={[styles.scheduleAmount, { color: colors.text }]}>
              ₹{(inst.cumulativeTargetAmountInr / 1000).toFixed(0)}k
            </Text>
          </View>
        ))}
      </View>

      {/* Advice */}
      <View
        style={[
          styles.adviceBox,
          {
            backgroundColor:
              report.estimatedSection234cPenalInterestInr > 0 ? "#EF444415" : "#10B98115",
          },
        ]}
      >
        <Ionicons
          name={report.estimatedSection234cPenalInterestInr > 0 ? "warning" : "shield-checkmark"}
          size={14}
          color={report.estimatedSection234cPenalInterestInr > 0 ? "#EF4444" : "#10B981"}
        />
        <Text style={[styles.adviceText, { color: colors.text }]}>
          {report.estimatedSection234cPenalInterestInr > 0
            ? `Estimated Sec 234C penal interest: ₹${report.estimatedSection234cPenalInterestInr.toLocaleString("en-IN")}. Pay shortfall to stop 1%/mo interest!`
            : report.complianceAdvice}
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
    marginBottom: 10,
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
  switchRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  switchLabel: {
    fontSize: 11,
    fontWeight: "600",
    flex: 1,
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
  scheduleContainer: {
    flexDirection: "row",
    borderRadius: 12,
    padding: 10,
    alignItems: "center",
    justifyContent: "space-around",
    marginBottom: 10,
  },
  scheduleItem: {
    alignItems: "center",
  },
  scheduleDate: {
    fontSize: 10,
    fontWeight: "600",
    marginBottom: 2,
  },
  schedulePct: {
    fontSize: 11,
    fontWeight: "700",
    marginBottom: 2,
  },
  scheduleAmount: {
    fontSize: 12,
    fontWeight: "700",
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
export default AdvanceTaxForecasterCard;

