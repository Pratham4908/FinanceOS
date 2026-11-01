import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/constants/theme";
import { calculateCbdcWallet } from "@/lib/cbdcDigitalRupee";

export const CbdcDigitalRupeeCard: React.FC = () => {
  const { colors } = useTheme();

  const [fiveHundred, setFiveHundred] = useState("6");
  const [twoHundred, setTwoHundred] = useState("3");
  const [oneHundred, setOneHundred] = useState("8");
  const [fifty, setFifty] = useState("4");

  const report = calculateCbdcWallet({
    fiveHundredRupeesCount: Number(fiveHundred) || 0,
    twoHundredRupeesCount: Number(twoHundred) || 0,
    oneHundredRupeesCount: Number(oneHundred) || 0,
    fiftyRupeesCount: Number(fifty) || 0,
    twentyRupeesCount: 5,
    tenRupeesCount: 10,
    fiveRupeesCount: 4,
    twoRupeesCount: 5,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: "#3B82F6" }]}>
      <View style={styles.headerRow}>
        <View style={styles.titleWithIcon}>
          <View style={[styles.iconBadge, { backgroundColor: "#3B82F622" }]}>
            <Ionicons name="card" size={18} color="#3B82F6" />
          </View>
          <View>
            <Text style={[styles.title, { color: colors.text }]}>Digital Rupee (e₹ - CBDC)</Text>
            <Text style={[styles.subtitle, { color: colors.secondary }]}>
              RBI Sovereign Digital Fiat • 0% MDR • Offline Ready
            </Text>
          </View>
        </View>
        <View style={[styles.badge, { backgroundColor: "#3B82F6" }]}>
          <Text style={styles.badgeText}>SOVEREIGN e₹</Text>
        </View>
      </View>

      {/* Note denomination counts */}
      <View style={styles.inputsRow}>
        <View style={styles.inputCol}>
          <Text style={[styles.inputLabel, { color: colors.secondary }]}>₹500 Notes</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={fiveHundred}
            onChangeText={setFiveHundred}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={[styles.inputLabel, { color: colors.secondary }]}>₹200 Notes</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={twoHundred}
            onChangeText={setTwoHundred}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={[styles.inputLabel, { color: colors.secondary }]}>₹100 Notes</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={oneHundred}
            onChangeText={setOneHundred}
            keyboardType="numeric"
          />
        </View>
      </View>

      {/* Metrics Row */}
      <View style={[styles.metricsContainer, { backgroundColor: colors.background }]}>
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.secondary }]}>CBDC Balance</Text>
          <Text style={[styles.metricValue, { color: "#3B82F6" }]}>
            ₹{report.totalBalanceInr.toLocaleString("en-IN")}
          </Text>
        </View>
        <View style={styles.metricDivider} />
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.secondary }]}>Token Units</Text>
          <Text style={[styles.metricValue, { color: colors.text }]}>
            {report.totalTokensCount} Notes
          </Text>
        </View>
        <View style={styles.metricDivider} />
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.secondary }]}>MDR Fee</Text>
          <Text style={[styles.metricValue, { color: "#10B981" }]}>
            0% FREE
          </Text>
        </View>
      </View>

      {/* Parity Advice */}
      <View style={[styles.noteBox, { backgroundColor: "#3B82F615" }]}>
        <Ionicons name="shield-checkmark" size={14} color="#3B82F6" />
        <Text style={[styles.noteText, { color: colors.text }]}>
          {report.legalTenderStatus}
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
    color: "#fff",
    fontSize: 10,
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
export default CbdcDigitalRupeeCard;

