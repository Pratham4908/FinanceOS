import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from "react-native";
import {
  compareSection54Vs54ec,
  SEC_54_CAP,
  SEC_54EC_CAP,
  SEC_54EC_COUPON_RATE,
} from "@/lib/section54vs54ecComparisonRules";

export function Section54vs54ecComparisonCard() {
  const [gainInput, setGainInput] = useState<string>("7500000");
  const [assetType, setAssetType] = useState<"RESIDENTIAL_HOUSE" | "LAND_OR_COMMERCIAL_BUILDING">(
    "RESIDENTIAL_HOUSE"
  );
  const [taxRateInput, setTaxRateInput] = useState<string>("20");

  const gain = parseFloat(gainInput) || 0;
  const taxRate = parseFloat(taxRateInput) || 20;

  const result = compareSection54Vs54ec({
    longTermCapitalGainAmount: gain,
    transferredAssetType: assetType,
    taxSlabRatePercent: taxRate,
  });

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 299 • SEC 54 VS 54EC</Text>
        </View>
        <Text style={styles.headerSubtitle}>House vs Bond Comparison</Text>
      </View>

      <Text style={styles.title}>Section 54 vs 54EC Reinvestment Matrix</Text>
      <Text style={styles.description}>
        Compare tax shelter, statutory ceilings, lock-in duration (3 vs 5 years), and annual yields
        between reinvesting LTCG into residential real estate (Sec 54) vs capital gain bonds (Sec 54EC).
      </Text>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Long-Term Capital Gain (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={gainInput}
            onChangeText={setGainInput}
            placeholder="7500000"
            placeholderTextColor="#64748b"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={styles.label}>LTCG Tax Rate (%)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={taxRateInput}
            onChangeText={setTaxRateInput}
            placeholder="20"
            placeholderTextColor="#64748b"
          />
        </View>
      </View>

      <View style={styles.typeSelector}>
        <TouchableOpacity
          style={[styles.typeBtn, assetType === "RESIDENTIAL_HOUSE" && styles.typeBtnActive]}
          onPress={() => setAssetType("RESIDENTIAL_HOUSE")}
        >
          <Text
            style={[
              styles.typeBtnText,
              assetType === "RESIDENTIAL_HOUSE" && styles.typeBtnTextActive,
            ]}
          >
            Residential House Sold
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.typeBtn,
            assetType === "LAND_OR_COMMERCIAL_BUILDING" && styles.typeBtnActive,
          ]}
          onPress={() => setAssetType("LAND_OR_COMMERCIAL_BUILDING")}
        >
          <Text
            style={[
              styles.typeBtnText,
              assetType === "LAND_OR_COMMERCIAL_BUILDING" && styles.typeBtnTextActive,
            ]}
          >
            Land / Commercial Sold
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.compareGrid}>
        {/* Section 54 Column */}
        <View style={styles.compareCol}>
          <View style={styles.colHeaderSec}>
            <Text style={styles.colHeaderTitle}>SECTION 54</Text>
            <Text style={styles.colHeaderSub}>House Property</Text>
          </View>
          <Text style={styles.metricValGreen}>
            ₹{result.section54Profile.maxExemptionAllowed.toLocaleString("en-IN")}
          </Text>
          <Text style={styles.metricLabel}>Max Exemption</Text>

          <View style={styles.metricDivider} />
          <Text style={styles.specLabel}>Lock-in: 3 Years</Text>
          <Text style={styles.specLabel}>Cap: ₹10 Crores</Text>
          <Text style={styles.specLabel}>Yield: Rental + Growth</Text>
          <Text style={styles.specLabel}>
            Eligibility: {result.section54Profile.isAssetEligible ? "ELIGIBLE" : "DENIED"}
          </Text>
        </View>

        {/* Section 54EC Column */}
        <View style={styles.compareCol}>
          <View style={styles.colHeaderBond}>
            <Text style={styles.colHeaderTitle}>SECTION 54EC</Text>
            <Text style={styles.colHeaderSub}>Infra Bonds</Text>
          </View>
          <Text style={styles.metricValBlue}>
            ₹{result.section54ecProfile.maxExemptionAllowed.toLocaleString("en-IN")}
          </Text>
          <Text style={styles.metricLabel}>Max Exemption</Text>

          <View style={styles.metricDivider} />
          <Text style={styles.specLabel}>Lock-in: 5 Years</Text>
          <Text style={styles.specLabel}>Cap: ₹50 Lakhs</Text>
          <Text style={styles.specLabel}>Yield: 5.25% Coupon</Text>
          <Text style={styles.specLabel}>Eligibility: ELIGIBLE</Text>
        </View>
      </View>

      <View style={styles.recBox}>
        <Text style={styles.recTitle}>Strategy Blueprint:</Text>
        <Text style={styles.recText}>{result.optimalStrategyRecommendation}</Text>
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
    backgroundColor: "#0f766e",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  tagText: {
    color: "#5eead4",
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
  typeSelector: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 10,
  },
  typeBtn: {
    flex: 1,
    backgroundColor: "#1e293b",
    paddingVertical: 7,
    borderRadius: 8,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#334155",
  },
  typeBtnActive: {
    backgroundColor: "#0d9488",
    borderColor: "#2dd4bf",
  },
  typeBtnText: {
    fontSize: 11,
    color: "#94a3b8",
    fontWeight: "600",
  },
  typeBtnTextActive: {
    color: "#ffffff",
    fontWeight: "700",
  },
  compareGrid: {
    flexDirection: "row",
    gap: 10,
    marginVertical: 6,
  },
  compareCol: {
    flex: 1,
    backgroundColor: "#1e293b",
    borderRadius: 10,
    padding: 10,
    alignItems: "center",
  },
  colHeaderSec: {
    backgroundColor: "#064e3b",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    alignItems: "center",
    width: "100%",
    marginBottom: 6,
  },
  colHeaderBond: {
    backgroundColor: "#1e3a8a",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    alignItems: "center",
    width: "100%",
    marginBottom: 6,
  },
  colHeaderTitle: {
    fontSize: 11,
    fontWeight: "800",
    color: "#ffffff",
  },
  colHeaderSub: {
    fontSize: 9,
    color: "#cbd5e1",
  },
  metricValGreen: {
    fontSize: 16,
    color: "#4ade80",
    fontWeight: "800",
    marginVertical: 2,
  },
  metricValBlue: {
    fontSize: 16,
    color: "#38bdf8",
    fontWeight: "800",
    marginVertical: 2,
  },
  metricLabel: {
    fontSize: 10,
    color: "#94a3b8",
  },
  metricDivider: {
    height: 1,
    backgroundColor: "#334155",
    width: "100%",
    marginVertical: 6,
  },
  specLabel: {
    fontSize: 10,
    color: "#cbd5e1",
    marginVertical: 1,
    textAlign: "center",
  },
  recBox: {
    backgroundColor: "#090d16",
    borderRadius: 8,
    padding: 10,
    marginTop: 6,
  },
  recTitle: {
    color: "#f8fafc",
    fontSize: 12,
    fontWeight: "700",
    marginBottom: 2,
  },
  recText: {
    color: "#94a3b8",
    fontSize: 11,
    lineHeight: 16,
  },
});

