import React, { useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, TextInput } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/constants/theme";
import {
  calculateSgbSecondaryArbitrage,
  SgbTrancheMarketData,
} from "@/lib/sgbSecondaryMarketArbitrage";

export const SgbSecondaryArbitrageCard: React.FC = () => {
  const { colors } = useTheme();

  const [tradingPrice, setTradingPrice] = useState("7250");
  const [spotPrice, setSpotPrice] = useState("7800");
  const [issuePrice, setIssuePrice] = useState("5200");
  const [tenureYears, setTenureYears] = useState("2.5");
  const [symbol, setSymbol] = useState("SGBNOV28");

  const marketData: SgbTrancheMarketData = {
    symbol,
    issuePricePerGramInr: Number(issuePrice) || 5200,
    currentMarketTradingPriceInr: Number(tradingPrice) || 7250,
    physicalGoldSpotPricePerGramInr: Number(spotPrice) || 7800,
    maturityDate: "2028-11-20",
    remainingYearsToMaturity: Number(tenureYears) || 2.5,
  };

  const report = calculateSgbSecondaryArbitrage(marketData);

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.titleWithIcon}>
          <View style={[styles.iconBadge, { backgroundColor: "#F59E0B22" }]}>
            <Ionicons name="sparkles" size={18} color="#F59E0B" />
          </View>
          <View>
            <Text style={[styles.title, { color: colors.text }]}>SGB Secondary Arbitrage</Text>
            <Text style={[styles.subtitle, { color: colors.secondary }]}>
              Discount vs Spot • 2.5% Sovereign Coupon
            </Text>
          </View>
        </View>
        <View
          style={[
            styles.badge,
            { backgroundColor: report.isLucrativeArbitrage ? "#10B98122" : "#3B82F622" },
          ]}
        >
          <Text
            style={[
              styles.badgeText,
              { color: report.isLucrativeArbitrage ? "#10B981" : "#3B82F6" },
            ]}
          >
            {report.discountVsSpotPct}% DISCOUNT
          </Text>
        </View>
      </View>

      {/* Inputs */}
      <View style={styles.inputsRow}>
        <View style={styles.inputCol}>
          <Text style={[styles.inputLabel, { color: colors.secondary }]}>NSE Price (₹/g)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={tradingPrice}
            onChangeText={setTradingPrice}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={[styles.inputLabel, { color: colors.secondary }]}>Spot Gold (₹/g)</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={spotPrice}
            onChangeText={setSpotPrice}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={[styles.inputLabel, { color: colors.secondary }]}>Yrs to RBI Exit</Text>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border }]}
            value={tenureYears}
            onChangeText={setTenureYears}
            keyboardType="numeric"
          />
        </View>
      </View>

      {/* Metrics Row */}
      <View style={[styles.metricsContainer, { backgroundColor: colors.background }]}>
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.secondary }]}>Arbitrage / 10g</Text>
          <Text style={[styles.metricValue, { color: "#10B981" }]}>
            ₹{report.tenGramArbitrageSavingsInr.toLocaleString("en-IN")}
          </Text>
        </View>
        <View style={styles.metricDivider} />
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.secondary }]}>Coupon Yield</Text>
          <Text style={[styles.metricValue, { color: "#F59E0B" }]}>
            {report.effectiveCouponYieldOnPricePct}% p.a.
          </Text>
        </View>
        <View style={styles.metricDivider} />
        <View style={styles.metricItem}>
          <Text style={[styles.metricLabel, { color: colors.secondary }]}>Effective YTM</Text>
          <Text style={[styles.metricValue, { color: "#6366F1" }]}>
            {report.annualizedYtmPct}% p.a.
          </Text>
        </View>
      </View>

      {/* Note */}
      <View style={[styles.noteBox, { backgroundColor: "#10B98115" }]}>
        <Ionicons name="shield-checkmark" size={14} color="#10B981" />
        <Text style={[styles.noteText, { color: colors.text }]}>
          Tax-Free Sovereign Maturity at 100% IBJA gold rate with zero GST & making loss!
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
    marginBottom: 14,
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
    marginBottom: 12,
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
export default SgbSecondaryArbitrageCard;

