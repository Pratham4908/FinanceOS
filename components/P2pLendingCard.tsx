import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/constants/theme";
import { calculateP2pArbitrage } from "@/lib/p2pLendingArbitrage";

export const P2pLendingCard: React.FC = () => {
  const { colors } = useTheme();

  const [principal, setPrincipal] = useState("500000");
  const [grossRate, setGrossRate] = useState("12.0");
  const [npaRate, setNpaRate] = useState("2.5");

  const report = calculateP2pArbitrage({
    investedPrincipalInr: Number(principal) || 500000,
    advertisedGrossInterestRatePct: Number(grossRate) || 12.0,
    historicalNpaDefaultRatePct: Number(npaRate) || 2.5,
    platformManagementFeePct: 1.0,
    investorTaxSlabRatePct: 30,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.titleWithIcon}>
          <View style={[styles.iconBadge, { backgroundColor: "#8B5CF622" }]}>
            <Ionicons name="people" size={18} color="#8B5CF6" />
          </View>
          <View>
            <Text style={[styles.title, { color: colors.text }]}>P2P Lending Risk-Adjusted Arbitrage</Text>
            <Text style={[styles.subtitle, { color: colors.secondary }]}>
              NPA Default Provisioning • RBI ₹50L Cap
            </Text>
          </View>
        </View>
        <View style={[styles.badge, { backgroundColor: "#8B5CF622" }]}>
          <Text style={[styles.badgeText, { color: "#8B5CF6" }]}>
            {report.postTaxYieldPct}% NET
          </Text>
        </View>
      </View>

      {/* Inputs */}
      <View style={styles.inputsRow}>
        <View style={styles.inputCol}>
          <Text style={[styles.inputLabel, { color: colors.secondary }]}>Principal (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={principal}
            onChangeText={setPrincipal}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={[styles.inputLabel, { color: colors.secondary }]}>Gross Rate (%)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={grossRate}
            onChangeText={setGrossRate}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={[styles.inputLabel, { color: colors.secondary }]}>NPA Default (%)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={npaRate}
            onChangeText={setNpaRate}
            keyboardType="numeric"
          />
        </View>
      </View>

      {/* Breakdown */}
      <View style={[styles.metricsContainer, { backgroundColor: colors.background }]}>
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.secondary }]}>Gross Gain</Text>
          <Text style={[styles.metricValue, { color: "#10B981" }]}>
            +₹{report.grossInterestEarnedInr.toLocaleString("en-IN")}
          </Text>
        </View>
        <View style={styles.metricDivider} />
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.secondary }]}>NPA Defaults</Text>
          <Text style={[styles.metricValue, { color: "#EF4444" }]}>
            -₹{report.npaDefaultLossInr.toLocaleString("en-IN")}
          </Text>
        </View>
        <View style={styles.metricDivider} />
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.secondary }]}>Post-Tax Net</Text>
          <Text style={[styles.metricValue, { color: "#8B5CF6", fontWeight: "800" }]}>
            ₹{report.postTaxNetInHandInr.toLocaleString("en-IN")}
          </Text>
        </View>
      </View>

      {/* Risk verdict */}
      <View style={[styles.noteBox, { backgroundColor: "#8B5CF615" }]}>
        <Ionicons name="alert-circle" size={14} color="#8B5CF6" />
        <Text style={[styles.noteText, { color: colors.text }]}>
          {report.riskVerdict}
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
export default P2pLendingCard;

