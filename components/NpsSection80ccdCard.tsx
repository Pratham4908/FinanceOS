import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/constants/theme";
import { calculateNps80ccd } from "@/lib/npsSection80ccd";

export const NpsSection80ccdCard: React.FC = () => {
  const { colors } = useTheme();

  const [contribution, setContribution] = useState("50000");
  const [age, setAge] = useState("30");

  const report = calculateNps80ccd({
    annualContributionInr: Number(contribution) || 50000,
    currentAge: Number(age) || 30,
    retirementAge: 60,
    expectedNpsCagrPct: 10.5,
    taxSlabRatePct: 30,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.titleWithIcon}>
          <View style={[styles.iconBadge, { backgroundColor: "#10B98122" }]}>
            <Ionicons name="shield-checkmark" size={18} color="#10B981" />
          </View>
          <View>
            <Text style={[styles.title, { color: colors.text }]}>NPS Sec 80CCD(1B) Extra ₹50k</Text>
            <Text style={[styles.subtitle, { color: colors.secondary }]}>
              Exclusive Tax Deduction Above ₹1.5L 80C Cap
            </Text>
          </View>
        </View>
        <View style={[styles.badge, { backgroundColor: "#10B98122" }]}>
          <Text style={[styles.badgeText, { color: "#10B981" }]}>
            {report.wealthMultiplier}x WEALTH
          </Text>
        </View>
      </View>

      {/* Inputs */}
      <View style={styles.inputsRow}>
        <View style={styles.inputCol}>
          <Text style={[styles.inputLabel, { color: colors.secondary }]}>Annual NPS (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={contribution}
            onChangeText={setContribution}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={[styles.inputLabel, { color: colors.secondary }]}>Current Age</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={age}
            onChangeText={setAge}
            keyboardType="numeric"
          />
        </View>
      </View>

      {/* Metrics Row */}
      <View style={[styles.metricsContainer, { backgroundColor: colors.background }]}>
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.secondary }]}>Tax Saved / Yr</Text>
          <Text style={[styles.metricValue, { color: "#10B981" }]}>
            ₹{report.annualDirectTaxSavedInr.toLocaleString("en-IN")}
          </Text>
        </View>
        <View style={styles.metricDivider} />
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.secondary }]}>Age 60 Corpus</Text>
          <Text style={[styles.metricValue, { color: "#3B82F6" }]}>
            ₹{(report.projectedRetirementCorpusInr / 100000).toFixed(1)}L
          </Text>
        </View>
        <View style={styles.metricDivider} />
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.secondary }]}>Monthly Pension</Text>
          <Text style={[styles.metricValue, { color: "#F59E0B" }]}>
            ₹{report.estimatedMonthlyPensionInr.toLocaleString("en-IN")}
          </Text>
        </View>
      </View>

      {/* Note */}
      <View style={[styles.noteBox, { backgroundColor: "#10B98115" }]}>
        <Ionicons name="sparkles" size={14} color="#10B981" />
        <Text style={[styles.noteText, { color: colors.text }]}>
          Total tax saved over career: ₹{(report.totalTaxSavedOverCareerInr / 100000).toFixed(2)} Lakhs! 60% lump sum at 60 is completely tax free.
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
export default NpsSection80ccdCard;

