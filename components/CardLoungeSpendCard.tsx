import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/constants/theme";
import { evaluateCardLoungeEligibility } from "@/lib/cardLoungeSpendTracker";

export const CardLoungeSpendCard: React.FC = () => {
  const { colors } = useTheme();

  const [cardName, setCardName] = useState("HDFC Regalia Gold");
  const [spent, setSpent] = useState("38000");
  const [threshold, setThreshold] = useState("50000");

  const report = evaluateCardLoungeEligibility({
    cardRule: {
      cardName,
      quarterlySpendThresholdInr: Number(threshold) || 50000,
      complimentaryVisitsPerQuarter: 3,
      guestFeePayableIfThresholdMissedInr: 1500,
    },
    currentQuarterSpendSoFarInr: Number(spent) || 38000,
    plannedLoungeVisitsThisQuarter: 2,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.titleWithIcon}>
          <View style={[styles.iconBadge, { backgroundColor: "#3B82F622" }]}>
            <Ionicons name="airplane" size={18} color="#3B82F6" />
          </View>
          <View>
            <Text style={[styles.title, { color: colors.text }]}>Card Airport Lounge Tracker</Text>
            <Text style={[styles.subtitle, { color: colors.secondary }]}>
              Quarterly Spend Threshold • Avoid ₹1,500 Guest Fee
            </Text>
          </View>
        </View>
        <View
          style={[
            styles.badge,
            { backgroundColor: report.isLoungeUnlocked ? "#10B98122" : "#F59E0B22" },
          ]}
        >
          <Text
            style={[
              styles.badgeText,
              { color: report.isLoungeUnlocked ? "#10B981" : "#F59E0B" },
            ]}
          >
            {report.isLoungeUnlocked ? "UNLOCKED" : `${report.spendProgressPct}% SPENT`}
          </Text>
        </View>
      </View>

      {/* Inputs */}
      <View style={styles.inputsRow}>
        <View style={styles.inputCol}>
          <Text style={[styles.inputLabel, { color: colors.secondary }]}>Quarterly Target (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={threshold}
            onChangeText={setThreshold}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={[styles.inputLabel, { color: colors.secondary }]}>Current Spend (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={spent}
            onChangeText={setSpent}
            keyboardType="numeric"
          />
        </View>
      </View>

      {/* Metrics Row */}
      <View style={[styles.metricsContainer, { backgroundColor: colors.background }]}>
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.secondary }]}>Remaining Spend</Text>
          <Text
            style={[
              styles.metricValue,
              { color: report.remainingSpendToUnlockLoungeInr > 0 ? "#F59E0B" : "#10B981" },
            ]}
          >
            ₹{report.remainingSpendToUnlockLoungeInr.toLocaleString("en-IN")}
          </Text>
        </View>
        <View style={styles.metricDivider} />
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.secondary }]}>Free Visits</Text>
          <Text style={[styles.metricValue, { color: "#3B82F6" }]}>
            {report.complimentaryVisitsAvailable} Visits
          </Text>
        </View>
        <View style={styles.metricDivider} />
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.secondary }]}>Guest Fee Value</Text>
          <Text style={[styles.metricValue, { color: "#10B981" }]}>
            ₹{report.isLoungeUnlocked ? "3,000 SAVED" : "₹1,500/visit"}
          </Text>
        </View>
      </View>

      {/* Guidance */}
      <View
        style={[
          styles.noteBox,
          { backgroundColor: report.isLoungeUnlocked ? "#10B98115" : "#F59E0B15" },
        ]}
      >
        <Ionicons
          name={report.isLoungeUnlocked ? "checkmark-circle" : "alert-circle"}
          size={14}
          color={report.isLoungeUnlocked ? "#10B981" : "#F59E0B"}
        />
        <Text style={[styles.noteText, { color: colors.text }]}>
          {report.actionGuidance}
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
export default CardLoungeSpendCard;

