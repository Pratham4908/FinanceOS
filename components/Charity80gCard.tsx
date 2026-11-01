import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/constants/theme";
import { calculateCharity80gDeductions } from "@/lib/charity80gTaxDeduction";

export const Charity80gCard: React.FC = () => {
  const { colors } = useTheme();

  const [pmCares, setPmCares] = useState("25000");
  const [trustDonation, setTrustDonation] = useState("20000");

  const report = calculateCharity80gDeductions({
    donations: [
      {
        doneeName: "PM CARES / Relief Fund",
        donationCategory: "100_pct_no_limit_pm_cares",
        donationAmountInr: Number(pmCares) || 0,
      },
      {
        doneeName: "Approved NGO Trust",
        donationCategory: "50_pct_with_10pct_agi_limit_charitable_trust",
        donationAmountInr: Number(trustDonation) || 0,
      },
    ],
    adjustedGrossTotalIncomeInr: 1200000,
    taxSlabRatePct: 30,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.titleWithIcon}>
          <View style={[styles.iconBadge, { backgroundColor: "#10B98122" }]}>
            <Ionicons name="heart" size={18} color="#10B981" />
          </View>
          <View>
            <Text style={[styles.title, { color: colors.text }]}>Section 80G Donations Exemption</Text>
            <Text style={[styles.subtitle, { color: colors.secondary }]}>
              100% vs 50% Category Limits • ₹2k Cash Cap
            </Text>
          </View>
        </View>
        <View style={[styles.badge, { backgroundColor: "#10B98122" }]}>
          <Text style={[styles.badgeText, { color: "#10B981" }]}>
            ₹{report.annualTaxSavedInr} SAVED
          </Text>
        </View>
      </View>

      {/* Inputs */}
      <View style={styles.inputsRow}>
        <View style={styles.inputCol}>
          <Text style={[styles.inputLabel, { color: colors.secondary }]}>100% Fund (PM CARES) (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={pmCares}
            onChangeText={setPmCares}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={[styles.inputLabel, { color: colors.secondary }]}>50% Trust (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={trustDonation}
            onChangeText={setTrustDonation}
            keyboardType="numeric"
          />
        </View>
      </View>

      {/* Metrics Row */}
      <View style={[styles.metricsContainer, { backgroundColor: colors.background }]}>
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.secondary }]}>Total Donated</Text>
          <Text style={[styles.metricValue, { color: colors.text }]}>
            ₹{report.totalDonationPaidInr.toLocaleString("en-IN")}
          </Text>
        </View>
        <View style={styles.metricDivider} />
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.secondary }]}>Eligible 80G</Text>
          <Text style={[styles.metricValue, { color: "#10B981" }]}>
            ₹{report.totalEligible80gDeductionInr.toLocaleString("en-IN")}
          </Text>
        </View>
        <View style={styles.metricDivider} />
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.secondary }]}>Tax Relief (~31.2%)</Text>
          <Text style={[styles.metricValue, { color: "#3B82F6", fontWeight: "800" }]}>
            ₹{report.annualTaxSavedInr.toLocaleString("en-IN")}
          </Text>
        </View>
      </View>

      {/* Cash Warning */}
      <View style={[styles.noteBox, { backgroundColor: "#10B98115" }]}>
        <Ionicons name="shield-checkmark" size={14} color="#10B981" />
        <Text style={[styles.noteText, { color: colors.text }]}>
          Ensure 10BE donation receipts with 80G registration numbers are collected for electronic verification in ITR.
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
export default Charity80gCard;

