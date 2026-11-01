import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/constants/theme";
import { calculateFuelAndTollWaivers } from "@/lib/tollFuelSurchargeTracker";

export const TollFuelSurchargeCard: React.FC = () => {
  const { colors } = useTheme();

  const [fuelSpend, setFuelSpend] = useState("8000");
  const [tollSpend, setTollSpend] = useState("2400");

  const report = calculateFuelAndTollWaivers({
    monthlyFuelSpendInr: Number(fuelSpend) || 8000,
    monthlyFastagTollInr: Number(tollSpend) || 2400,
    averageTxAmountInr: 2000,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.titleWithIcon}>
          <View style={[styles.iconBadge, { backgroundColor: "#10B98122" }]}>
            <Ionicons name="car" size={18} color="#10B981" />
          </View>
          <View>
            <Text style={[styles.title, { color: colors.text }]}>FASTag Toll & Fuel Surcharge</Text>
            <Text style={[styles.subtitle, { color: colors.secondary }]}>
              1% Surcharge + 18% GST Reversal Monitor
            </Text>
          </View>
        </View>
        <View style={[styles.badge, { backgroundColor: "#10B98122" }]}>
          <Text style={[styles.badgeText, { color: "#10B981" }]}>
            ₹{report.annualFuelSurchargeWaiverTotalInr}/YR SAVED
          </Text>
        </View>
      </View>

      {/* Inputs */}
      <View style={styles.inputsRow}>
        <View style={styles.inputCol}>
          <Text style={[styles.inputLabel, { color: colors.secondary }]}>Monthly Fuel (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={fuelSpend}
            onChangeText={setFuelSpend}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={[styles.inputLabel, { color: colors.secondary }]}>Monthly Toll (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={tollSpend}
            onChangeText={setTollSpend}
            keyboardType="numeric"
          />
        </View>
      </View>

      {/* Metrics Row */}
      <View style={[styles.metricsContainer, { backgroundColor: colors.background }]}>
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.secondary }]}>Monthly Waiver</Text>
          <Text style={[styles.metricValue, { color: "#10B981" }]}>
            ₹{report.monthlyFuelSurchargeSavedInr + report.monthlyGstSavedOnSurchargeInr}
          </Text>
        </View>
        <View style={styles.metricDivider} />
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.secondary }]}>Annual Fuel Spend</Text>
          <Text style={[styles.metricValue, { color: colors.text }]}>
            ₹{(report.annualFuelSpendInr / 1000).toFixed(0)}k
          </Text>
        </View>
        <View style={styles.metricDivider} />
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.secondary }]}>Annual Tolls</Text>
          <Text style={[styles.metricValue, { color: "#F59E0B" }]}>
            ₹{(report.annualTollSpendInr / 1000).toFixed(0)}k
          </Text>
        </View>
      </View>

      {/* Advice */}
      <View style={[styles.adviceBox, { backgroundColor: "#10B98115" }]}>
        <Ionicons name="pricetag" size={14} color="#10B981" />
        <Text style={[styles.adviceText, { color: colors.text }]}>
          {report.tollOptimizingAdvice}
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
export default TollFuelSurchargeCard;

