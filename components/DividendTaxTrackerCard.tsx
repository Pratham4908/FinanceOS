import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/constants/theme";
import { calculateDividendTax } from "@/lib/dividendTaxTracker";

export const DividendTaxTrackerCard: React.FC = () => {
  const { colors } = useTheme();

  const [tcsDiv, setTcsDiv] = useState("12000");
  const [infyDiv, setInfyDiv] = useState("4500");
  const [itcDiv, setItcDiv] = useState("8000");

  const report = calculateDividendTax({
    dividends: [
      { companyOrFundName: "TCS", grossDividendInr: Number(tcsDiv) || 0 },
      { companyOrFundName: "Infosys", grossDividendInr: Number(infyDiv) || 0 },
      { companyOrFundName: "ITC", grossDividendInr: Number(itcDiv) || 0 },
    ],
    investorTaxSlabRatePct: 30,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.titleWithIcon}>
          <View style={[styles.iconBadge, { backgroundColor: "#3B82F622" }]}>
            <Ionicons name="pie-chart" size={18} color="#3B82F6" />
          </View>
          <View>
            <Text style={[styles.title, { color: colors.text }]}>Dividend Tax & Section 194 TDS</Text>
            <Text style={[styles.subtitle, { color: colors.secondary }]}>
              10% TDS Above ₹5,000 • Slab Rate Taxation
            </Text>
          </View>
        </View>
        <View style={[styles.badge, { backgroundColor: "#3B82F622" }]}>
          <Text style={[styles.badgeText, { color: "#3B82F6" }]}>
            ₹{report.totalTdsDeductedInr} TDS
          </Text>
        </View>
      </View>

      {/* Dividend Inputs */}
      <View style={styles.inputsRow}>
        <View style={styles.inputCol}>
          <Text style={[styles.inputLabel, { color: colors.secondary }]}>TCS Div (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={tcsDiv}
            onChangeText={setTcsDiv}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={[styles.inputLabel, { color: colors.secondary }]}>Infy Div (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={infyDiv}
            onChangeText={setInfyDiv}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={[styles.inputLabel, { color: colors.secondary }]}>ITC Div (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={itcDiv}
            onChangeText={setItcDiv}
            keyboardType="numeric"
          />
        </View>
      </View>

      {/* Metrics Row */}
      <View style={[styles.metricsContainer, { backgroundColor: colors.background }]}>
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.secondary }]}>Total Gross</Text>
          <Text style={[styles.metricValue, { color: colors.text }]}>
            ₹{report.totalGrossDividendsInr.toLocaleString("en-IN")}
          </Text>
        </View>
        <View style={styles.metricDivider} />
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.secondary }]}>10% TDS Deducted</Text>
          <Text style={[styles.metricValue, { color: "#F59E0B" }]}>
            ₹{report.totalTdsDeductedInr.toLocaleString("en-IN")}
          </Text>
        </View>
        <View style={styles.metricDivider} />
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.secondary }]}>Net In-Hand</Text>
          <Text style={[styles.metricValue, { color: "#10B981" }]}>
            ₹{report.netInHandDividendInr.toLocaleString("en-IN")}
          </Text>
        </View>
      </View>

      {/* Note */}
      <View style={[styles.noteBox, { backgroundColor: "#3B82F615" }]}>
        <Ionicons name="information-circle" size={14} color="#3B82F6" />
        <Text style={[styles.noteText, { color: colors.text }]}>
          TDS applied on: {report.companiesWithTdsDeductions.join(", ") || "None"} (&gt;₹5,000 threshold). Claim this TDS credit in your ITR Schedule TDS2!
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
export default DividendTaxTrackerCard;

