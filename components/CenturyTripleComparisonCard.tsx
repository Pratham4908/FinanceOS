import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/constants/theme";
import { compareCenturyTripleWealth } from "@/lib/centuryTripleComparison";

export const CenturyTripleComparisonCard: React.FC = () => {
  const { colors } = useTheme();

  const [deposit, setDeposit] = useState("150000"); // 1.5 Lakhs

  const report = compareCenturyTripleWealth({
    annualDepositInr: Number(deposit) || 150000,
    depositYears: 15,
    totalTenureYears: 21,
    ssyRatePct: 8.2,
    ppfRatePct: 7.1,
    equityMfCagrPct: 12.5,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: "#F59E0B" }]}>
      <View style={styles.headerRow}>
        <View style={styles.titleWithIcon}>
          <View style={[styles.iconBadge, { backgroundColor: "#F59E0B22" }]}>
            <Ionicons name="trophy" size={18} color="#F59E0B" />
          </View>
          <View>
            <Text style={[styles.title, { color: colors.text }]}>Century Wealth: SSY vs PPF vs Equity</Text>
            <Text style={[styles.subtitle, { color: colors.secondary }]}>
              21-Year Triple Compounding Matrix
            </Text>
          </View>
        </View>
        <View style={[styles.badge, { backgroundColor: "#F59E0B22" }]}>
          <Text style={[styles.badgeText, { color: "#F59E0B" }]}>
            FEATURE #100
          </Text>
        </View>
      </View>

      {/* Input */}
      <View style={styles.inputRow}>
        <Text style={[styles.inputLabel, { color: colors.secondary }]}>Annual 80C Contribution (₹):</Text>
        <TextInput
          style={[styles.input, { color: colors.text, borderColor: colors.border }]}
          value={deposit}
          onChangeText={setDeposit}
          keyboardType="numeric"
        />
      </View>

      {/* Triple Pillar Grid */}
      <View style={[styles.metricsContainer, { backgroundColor: colors.background }]}>
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.secondary }]}>PPF (7.1% EEE)</Text>
          <Text style={[styles.metricValue, { color: "#3B82F6" }]}>
            ₹{(report.ppfCorpusInr / 100000).toFixed(1)}L
          </Text>
          <Text style={[styles.metricSub, { color: colors.secondary }]}>Guaranteed</Text>
        </View>
        <View style={styles.metricDivider} />
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.secondary }]}>SSY (8.2% EEE)</Text>
          <Text style={[styles.metricValue, { color: "#F59E0B" }]}>
            ₹{(report.ssyCorpusInr / 100000).toFixed(1)}L
          </Text>
          <Text style={[styles.metricSub, { color: "#F59E0B" }]}>+₹{(report.ssyVsPpfGainInr / 100000).toFixed(1)}L</Text>
        </View>
        <View style={styles.metricDivider} />
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.secondary }]}>Equity Index Net</Text>
          <Text style={[styles.metricValue, { color: "#10B981" }]}>
            ₹{(report.equityMfPostTaxCorpusInr / 100000).toFixed(1)}L
          </Text>
          <Text style={[styles.metricSub, { color: "#10B981" }]}>+₹{(report.equityVsSsyGainInr / 100000).toFixed(1)}L</Text>
        </View>
      </View>

      {/* Verdict */}
      <View style={[styles.noteBox, { backgroundColor: "#F59E0B15" }]}>
        <Ionicons name="sparkles" size={14} color="#F59E0B" />
        <Text style={[styles.noteText, { color: colors.text }]}>
          {report.verdict}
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
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 12,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: "600",
  },
  input: {
    flex: 1,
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
    textAlign: "center",
  },
  metricValue: {
    fontSize: 14,
    fontWeight: "800",
  },
  metricSub: {
    fontSize: 10,
    fontWeight: "600",
    marginTop: 2,
  },
  metricDivider: {
    width: 1,
    height: 30,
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
export default CenturyTripleComparisonCard;

