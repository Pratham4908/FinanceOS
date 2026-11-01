import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/constants/theme";
import { calculateBuyVsRentCompass } from "@/lib/buyVsRentCompass";

export const BuyVsRentCompassCard: React.FC = () => {
  const { colors } = useTheme();

  const [propertyPrice, setPropertyPrice] = useState("8000000"); // 80 Lakhs
  const [rent, setRent] = useState("22000");

  const report = calculateBuyVsRentCompass({
    propertyPriceInr: Number(propertyPrice) || 8000000,
    monthlyRentInr: Number(rent) || 22000,
    downPaymentPct: 20,
    homeLoanInterestRatePct: 8.5,
    homeLoanTenureYears: 20,
    propertyPriceAppreciationPct: 5.5,
    equityInvestmentReturnPct: 12.0,
  });

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.titleWithIcon}>
          <View style={[styles.iconBadge, { backgroundColor: "#8B5CF622" }]}>
            <Ionicons name="compass" size={18} color="#8B5CF6" />
          </View>
          <View>
            <Text style={[styles.title, { color: colors.text }]}>Buy vs Rent 20-Year Compass</Text>
            <Text style={[styles.subtitle, { color: colors.secondary }]}>
              Down Payment & Spread Compounding Arbitrage
            </Text>
          </View>
        </View>
        <View style={[styles.badge, { backgroundColor: "#10B98122" }]}>
          <Text style={[styles.badgeText, { color: "#10B981" }]}>
            {report.winner === "Buying Property" ? "BUY WINS" : "RENT WINS"}
          </Text>
        </View>
      </View>

      {/* Inputs */}
      <View style={styles.inputsRow}>
        <View style={styles.inputCol}>
          <Text style={[styles.inputLabel, { color: colors.secondary }]}>Home Price (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={propertyPrice}
            onChangeText={setPropertyPrice}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={[styles.inputLabel, { color: colors.secondary }]}>Monthly Rent (₹)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={rent}
            onChangeText={setRent}
            keyboardType="numeric"
          />
        </View>
      </View>

      {/* 20-Year Result Grid */}
      <View style={[styles.metricsContainer, { backgroundColor: colors.background }]}>
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.secondary }]}>Monthly Loan EMI</Text>
          <Text style={[styles.metricValue, { color: colors.text }]}>
            ₹{report.monthlyHomeLoanEmiInr.toLocaleString("en-IN")}
          </Text>
        </View>
        <View style={styles.metricDivider} />
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.secondary }]}>20-Yr Home Value</Text>
          <Text style={[styles.metricValue, { color: "#6366F1" }]}>
            ₹{(report.finalPropertyValueAt20YrsInr / 10000000).toFixed(2)} Cr
          </Text>
        </View>
        <View style={styles.metricDivider} />
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.secondary }]}>20-Yr Renter Wealth</Text>
          <Text style={[styles.metricValue, { color: "#10B981" }]}>
            ₹{(report.finalRenterInvestmentPortfolioInr / 10000000).toFixed(2)} Cr
          </Text>
        </View>
      </View>

      {/* Insight */}
      <View style={[styles.insightBox, { backgroundColor: "#8B5CF615" }]}>
        <Ionicons name="trending-up" size={14} color="#8B5CF6" />
        <Text style={[styles.insightText, { color: colors.text }]}>
          {report.financialInsight}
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
  insightBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    padding: 8,
    borderRadius: 8,
  },
  insightText: {
    fontSize: 11,
    flex: 1,
  },
});
export default BuyVsRentCompassCard;

