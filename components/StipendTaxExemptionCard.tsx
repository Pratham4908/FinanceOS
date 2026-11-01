import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Switch } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/constants/theme";
import { evaluateStipendTaxExemption } from "@/lib/stipendTaxExemption";

export const StipendTaxExemptionCard: React.FC = () => {
  const { colors } = useTheme();

  const [stipend, setStipend] = useState("5000"); // PM Internship
  const [grant, setGrant] = useState("6000");
  const [months, setMonths] = useState("12");
  const [isEducation, setIsEducation] = useState(true);

  const report = evaluateStipendTaxExemption({
    monthlyStipendInr: Number(stipend) || 5000,
    durationMonths: Number(months) || 12,
    oneTimeGrantInr: Number(grant) || 6000,
    isGrantedForEducationalTraining: isEducation,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.titleWithIcon}>
          <View style={[styles.iconBadge, { backgroundColor: "#10B98122" }]}>
            <Ionicons name="school" size={18} color="#10B981" />
          </View>
          <View>
            <Text style={[styles.title, { color: colors.text }]}>Internship / Stipend Sec 10(16)</Text>
            <Text style={[styles.subtitle, { color: colors.secondary }]}>
              PM Internship Scheme • 100% Tax-Free Scholarship
            </Text>
          </View>
        </View>
        <View
          style={[
            styles.badge,
            {
              backgroundColor: report.isFullyExemptUnderSection10_16
                ? "#10B98122"
                : "#EF444422",
            },
          ]}
        >
          <Text
            style={[
              styles.badgeText,
              {
                color: report.isFullyExemptUnderSection10_16 ? "#10B981" : "#EF4444",
              },
            ]}
          >
            {report.isFullyExemptUnderSection10_16 ? "100% EXEMPT" : "TAXABLE"}
          </Text>
        </View>
      </View>

      {/* Inputs */}
      <View style={styles.inputsRow}>
        <View style={styles.inputCol}>
          <Text style={[styles.inputLabel, { color: colors.secondary }]}>Monthly (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={stipend}
            onChangeText={setStipend}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={[styles.inputLabel, { color: colors.secondary }]}>Grant (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={grant}
            onChangeText={setGrant}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={[styles.inputLabel, { color: colors.secondary }]}>Tenure (Mo)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={months}
            onChangeText={setMonths}
            keyboardType="numeric"
          />
        </View>
      </View>

      {/* Educational training toggle */}
      <View style={styles.switchRow}>
        <Text style={[styles.switchLabel, { color: colors.secondary }]}>
          Certified for Education / Vocational Training
        </Text>
        <Switch
          value={isEducation}
          onValueChange={setIsEducation}
          trackColor={{ false: "#767577", true: "#10B981" }}
        />
      </View>

      {/* Metrics Row */}
      <View style={[styles.metricsContainer, { backgroundColor: colors.background }]}>
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.secondary }]}>Total Stipend</Text>
          <Text style={[styles.metricValue, { color: colors.text }]}>
            ₹{report.totalAnnualStipendInr.toLocaleString("en-IN")}
          </Text>
        </View>
        <View style={styles.metricDivider} />
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.secondary }]}>Taxable Under ITR</Text>
          <Text
            style={[
              styles.metricValue,
              { color: report.taxableStipendInr > 0 ? "#EF4444" : "#10B981", fontWeight: "800" },
            ]}
          >
            ₹{report.taxableStipendInr.toLocaleString("en-IN")}
          </Text>
        </View>
        <View style={styles.metricDivider} />
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.secondary }]}>194J TDS</Text>
          <Text style={[styles.metricValue, { color: "#10B981" }]}>
            ₹{report.applicableTdsUnderSection194J}
          </Text>
        </View>
      </View>

      {/* Advice */}
      <View style={[styles.noteBox, { backgroundColor: "#10B98115" }]}>
        <Ionicons name="school" size={14} color="#10B981" />
        <Text style={[styles.noteText, { color: colors.text }]}>
          {report.exemptionProvision}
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
    fontSize: 12,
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
export default StipendTaxExemptionCard;

