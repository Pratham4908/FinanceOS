import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/constants/theme";
import { compareSsyVsMutualFund } from "@/lib/ssyVsMutualFund";

export const SsyVsMfCard: React.FC = () => {
  const { colors } = useTheme();

  const [annualDeposit, setAnnualDeposit] = useState("150000");
  const [tenureYears, setTenureYears] = useState("15");

  const report = compareSsyVsMutualFund({
    annualInvestmentInr: Number(annualDeposit) || 150000,
    investmentYears: Number(tenureYears) || 15,
    maturityYears: 21,
    ssyRatePct: 8.2,
    equityMfCagrPct: 12.5,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.titleWithIcon}>
          <View style={[styles.iconBadge, { backgroundColor: "#EC489922" }]}>
            <Ionicons name="git-compare" size={18} color="#EC4899" />
          </View>
          <View>
            <Text style={[styles.title, { color: colors.text }]}>SSY vs Mutual Funds</Text>
            <Text style={[styles.subtitle, { color: colors.secondary }]}>
              21-Year Girl Child Wealth Compounding
            </Text>
          </View>
        </View>
        <View style={[styles.badge, { backgroundColor: "#10B98122" }]}>
          <Text style={[styles.badgeText, { color: "#10B981" }]}>
            +{report.equityOutperformanceMultiplier}x GAIN
          </Text>
        </View>
      </View>

      {/* Input */}
      <View style={styles.inputRow}>
        <View style={styles.inputCol}>
          <Text style={[styles.inputLabel, { color: colors.secondary }]}>Annual Contribution (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={annualDeposit}
            onChangeText={setAnnualDeposit}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={[styles.inputLabel, { color: colors.secondary }]}>Deposit Period (Yrs)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={tenureYears}
            onChangeText={setTenureYears}
            keyboardType="numeric"
          />
        </View>
      </View>

      {/* Comparison Grid */}
      <View style={[styles.gridContainer, { backgroundColor: colors.background }]}>
        <View style={styles.gridCard}>
          <Text style={[styles.gridLabel, { color: colors.secondary }]}>100% SSY (8.2% Sovereign)</Text>
          <Text style={[styles.gridValue, { color: "#F59E0B" }]}>
            ₹{(report.ssyCorpusInr / 100000).toFixed(2)} Lakhs
          </Text>
          <Text style={[styles.gridSub, { color: colors.secondary }]}>Guaranteed EEE</Text>
        </View>
        <View style={styles.gridDivider} />
        <View style={styles.gridCard}>
          <Text style={[styles.gridLabel, { color: colors.secondary }]}>100% Equity (Post 12.5% Tax)</Text>
          <Text style={[styles.gridValue, { color: "#10B981" }]}>
            ₹{(report.equityMfCorpusInr / 100000).toFixed(2)} Lakhs
          </Text>
          <Text style={[styles.gridSub, { color: colors.secondary }]}>+{((report.equityOutperformanceMultiplier - 1) * 100).toFixed(0)}% more wealth</Text>
        </View>
      </View>

      {/* 70:30 Hybrid Shield */}
      <View style={[styles.hybridRow, { backgroundColor: "#8B5CF615" }]}>
        <Ionicons name="shield-checkmark" size={16} color="#8B5CF6" />
        <View style={{ flex: 1 }}>
          <Text style={[styles.hybridTitle, { color: colors.text }]}>
            Recommended: 70% Equity + 30% SSY
          </Text>
          <Text style={[styles.hybridSub, { color: colors.secondary }]}>
            Generates ₹{(report.hybrid7030CorpusInr / 100000).toFixed(2)} Lakhs corpus with sovereign downside floor
          </Text>
        </View>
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
    fontSize: 16,
    fontWeight: "700",
  },
  subtitle: {
    fontSize: 12,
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
  gridContainer: {
    flexDirection: "row",
    borderRadius: 12,
    padding: 12,
    alignItems: "center",
    marginBottom: 10,
  },
  gridCard: {
    flex: 1,
    alignItems: "center",
  },
  gridLabel: {
    fontSize: 10,
    fontWeight: "600",
    marginBottom: 3,
    textAlign: "center",
  },
  gridValue: {
    fontSize: 16,
    fontWeight: "800",
    marginBottom: 2,
  },
  gridSub: {
    fontSize: 10,
  },
  gridDivider: {
    width: 1,
    height: 36,
    backgroundColor: "#e2e8f022",
  },
  hybridRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 10,
    borderRadius: 10,
  },
  hybridTitle: {
    fontSize: 12,
    fontWeight: "700",
  },
  hybridSub: {
    fontSize: 11,
  },
});
export default SsyVsMfCard;

