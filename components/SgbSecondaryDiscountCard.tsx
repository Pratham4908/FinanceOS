import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, Switch, TouchableOpacity } from "react-native";
import { calculateSgbSecondaryDiscountArbitrage } from "@/lib/sgbSecondaryDiscountArbitrageEngine";

export function SgbSecondaryDiscountCard() {
  const [spotPriceInput, setSpotPriceInput] = useState<string>("7500");
  const [sgbPriceInput, setSgbPriceInput] = useState<string>("7125");
  const [tenureInput, setTenureInput] = useState<string>("3");
  const [goldGrowthInput, setGoldGrowthInput] = useState<string>("8");
  const [heldTillMaturity, setHeldTillMaturity] = useState<boolean>(true);

  const spot = parseFloat(spotPriceInput) || 0;
  const sgb = parseFloat(sgbPriceInput) || 0;
  const tenure = parseFloat(tenureInput) || 1;
  const growth = parseFloat(goldGrowthInput) || 0;

  const result = calculateSgbSecondaryDiscountArbitrage({
    currentSpotGoldPricePerGram: spot,
    sgbSecondaryMarketPricePerGram: sgb,
    remainingTenureYears: tenure,
    expectedAnnualGoldAppreciationPercent: growth,
    heldUntilRbiRedemption: heldTillMaturity,
  });

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 293 • SGB SECONDARY ARBITRAGE</Text>
        </View>
        <Text style={styles.headerSubtitle}>2.5% Coupon + Tax-Free Exit</Text>
      </View>

      <Text style={styles.title}>SGB Secondary Market Discount & Yield Engine</Text>
      <Text style={styles.description}>
        Analyzes NSE/BSE secondary traded SGB tranches trading at discount to spot gold. Capital gains
        are 100% tax-free under Section 47(viic) when held until RBI redemption!
      </Text>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Spot Gold /gm (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={spotPriceInput}
            onChangeText={setSpotPriceInput}
            placeholder="7500"
            placeholderTextColor="#64748b"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={styles.label}>SGB Tranche /gm (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={sgbPriceInput}
            onChangeText={setSgbPriceInput}
            placeholder="7125"
            placeholderTextColor="#64748b"
          />
        </View>
      </View>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Years to RBI Maturity</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={tenureInput}
            onChangeText={setTenureInput}
            placeholder="3"
            placeholderTextColor="#64748b"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Expected Gold CAGR (%)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={goldGrowthInput}
            onChangeText={setGoldGrowthInput}
            placeholder="8"
            placeholderTextColor="#64748b"
          />
        </View>
      </View>

      <View style={styles.toggleRow}>
        <Text style={styles.toggleLabel}>Hold Until RBI Redemption Window:</Text>
        <Switch
          value={heldTillMaturity}
          onValueChange={setHeldTillMaturity}
          thumbColor={heldTillMaturity ? "#34d399" : "#f59e0b"}
        />
      </View>

      <View style={styles.metricGrid}>
        <View style={styles.metricCard}>
          <Text style={styles.metricLabel}>SECONDARY DISCOUNT</Text>
          <Text
            style={[
              styles.metricVal,
              result.discountPercentage > 0 ? styles.valGreen : styles.valRed,
            ]}
          >
            {result.discountPercentage}%
          </Text>
          <Text style={styles.metricSub}>
            ₹{result.discountPerGram.toLocaleString("en-IN")}/gm discount
          </Text>
        </View>

        <View style={styles.metricCard}>
          <Text style={styles.metricLabel}>PROJECTED IRR (CAGR)</Text>
          <Text style={styles.metricValGreen}>{result.annualizedIrrPercent}%</Text>
          <Text style={styles.metricSub}>Gold CAGR + 2.5% + Disc.</Text>
        </View>
      </View>

      <View style={styles.taxBox}>
        <View style={styles.taxHeaderRow}>
          <Text style={styles.taxTitle}>Section 47(viic) Tax Status:</Text>
          <Text
            style={[
              styles.taxBadge,
              result.isRedemptionTaxExemptUnder47viic ? styles.badgeExempt : styles.badgeTaxable,
            ]}
          >
            {result.isRedemptionTaxExemptUnder47viic ? "100% TAX-FREE" : "12.5% LTCG TAXABLE"}
          </Text>
        </View>
        <Text style={styles.taxText}>{result.taxImplicationSummary}</Text>
      </View>

      <View style={styles.recsBox}>
        {result.recommendations.map((rec, idx) => (
          <Text key={idx} style={styles.recText}>
            💡 {rec}
          </Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#0f172a",
    borderRadius: 14,
    padding: 16,
    marginVertical: 8,
    borderWidth: 1,
    borderColor: "#1e293b",
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  tag: {
    backgroundColor: "#78350f",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  tagText: {
    color: "#fbbf24",
    fontSize: 10,
    fontWeight: "700",
  },
  headerSubtitle: {
    color: "#94a3b8",
    fontSize: 12,
    fontWeight: "600",
  },
  title: {
    fontSize: 16,
    fontWeight: "700",
    color: "#f8fafc",
    marginBottom: 4,
  },
  description: {
    fontSize: 12,
    color: "#94a3b8",
    lineHeight: 17,
    marginBottom: 10,
  },
  inputsGrid: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 8,
  },
  inputCol: {
    flex: 1,
  },
  label: {
    fontSize: 11,
    color: "#94a3b8",
    marginBottom: 4,
    fontWeight: "600",
  },
  input: {
    backgroundColor: "#1e293b",
    color: "#f8fafc",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
    fontSize: 13,
    borderWidth: 1,
    borderColor: "#334155",
  },
  toggleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginVertical: 4,
  },
  toggleLabel: {
    fontSize: 12,
    color: "#cbd5e1",
  },
  metricGrid: {
    flexDirection: "row",
    gap: 10,
    marginVertical: 8,
  },
  metricCard: {
    flex: 1,
    backgroundColor: "#1e293b",
    borderRadius: 10,
    padding: 10,
    alignItems: "center",
  },
  metricLabel: {
    fontSize: 9,
    color: "#94a3b8",
    fontWeight: "700",
    letterSpacing: 0.6,
  },
  metricVal: {
    fontSize: 18,
    fontWeight: "800",
    marginVertical: 2,
  },
  metricValGreen: {
    fontSize: 18,
    color: "#4ade80",
    fontWeight: "800",
    marginVertical: 2,
  },
  valGreen: {
    color: "#4ade80",
  },
  valRed: {
    color: "#f87171",
  },
  metricSub: {
    fontSize: 10,
    color: "#cbd5e1",
  },
  taxBox: {
    backgroundColor: "#182234",
    borderRadius: 8,
    padding: 10,
    marginVertical: 6,
  },
  taxHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  taxTitle: {
    color: "#f8fafc",
    fontSize: 12,
    fontWeight: "600",
  },
  taxBadge: {
    fontSize: 10,
    fontWeight: "800",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  badgeExempt: {
    backgroundColor: "#065f46",
    color: "#6ee7b7",
  },
  badgeTaxable: {
    backgroundColor: "#854d0e",
    color: "#fde047",
  },
  taxText: {
    color: "#94a3b8",
    fontSize: 11,
    lineHeight: 15,
  },
  recsBox: {
    backgroundColor: "#090d16",
    borderRadius: 8,
    padding: 8,
  },
  recText: {
    color: "#cbd5e1",
    fontSize: 11,
    lineHeight: 15,
    marginVertical: 2,
  },
});

