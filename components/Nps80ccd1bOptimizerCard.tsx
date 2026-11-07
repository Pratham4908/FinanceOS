import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from "react-native";
import {
  calculateNps80ccd1bAllocation,
  SEC_80C_STATUTORY_CAP,
  SEC_80CCD1B_STATUTORY_CAP,
  MAX_COMBINED_SHELTER,
} from "@/lib/nps80ccd1bOptimizerRules";

export function Nps80ccd1bOptimizerCard() {
  const [npsInput, setNpsInput] = useState<string>("50000");
  const [other80cInput, setOther80cInput] = useState<string>("150000");
  const [taxSlabInput, setTaxSlabInput] = useState<string>("30");

  const npsVal = parseFloat(npsInput) || 0;
  const otherVal = parseFloat(other80cInput) || 0;
  const taxSlabVal = parseFloat(taxSlabInput) || 30;

  const result = calculateNps80ccd1bAllocation({
    npsTier1Contribution: npsVal,
    other80cInvestments: otherVal,
    marginalTaxBracketPercent: taxSlabVal,
  });

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 286 • SEC 80CCD(1B)</Text>
        </View>
        <Text style={styles.headerSubtitle}>₹2 Lakh Max Tax Shelter</Text>
      </View>

      <Text style={styles.title}>NPS Tier 1 Allocation Optimizer</Text>
      <Text style={styles.description}>
        Automatically routes NPS Tier 1 to Section 80CCD(1B) (exclusive ₹50k) to prevent wasting
        Section 80C headroom (₹1.5L ceiling) on other qualifying assets.
      </Text>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>NPS Tier 1 (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={npsInput}
            onChangeText={setNpsInput}
            placeholder="50000"
            placeholderTextColor="#64748b"
          />
        </View>

        <View style={styles.inputCol}>
          <Text style={styles.label}>Other 80C Assets (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={other80cInput}
            onChangeText={setOther80cInput}
            placeholder="150000"
            placeholderTextColor="#64748b"
          />
        </View>
      </View>

      <View style={styles.slabRow}>
        <Text style={styles.label}>Tax Slab: </Text>
        {[5, 20, 30].map((rate) => (
          <TouchableOpacity
            key={rate}
            style={[styles.slabChip, taxSlabVal === rate && styles.slabChipActive]}
            onPress={() => setTaxSlabInput(rate.toString())}
          >
            <Text
              style={[styles.slabChipText, taxSlabVal === rate && styles.slabChipTextActive]}
            >
              {rate}%
            </Text>
          </TouchableOpacity>
        ))}
        <Text style={styles.cessLabel}>+ 4% Health & Ed Cess</Text>
      </View>

      <View style={styles.resultsContainer}>
        <View style={styles.resultRow}>
          <Text style={styles.resLabel}>Section 80CCD(1B) Claimed:</Text>
          <Text style={styles.resValHighlight}>
            ₹{result.optimized.claimed80CCD1B.toLocaleString("en-IN")} / ₹
            {SEC_80CCD1B_STATUTORY_CAP.toLocaleString("en-IN")}
          </Text>
        </View>

        <View style={styles.resultRow}>
          <Text style={styles.resLabel}>Section 80C Claimed:</Text>
          <Text style={styles.resValHighlight}>
            ₹{result.optimized.claimed80C.toLocaleString("en-IN")} / ₹
            {SEC_80C_STATUTORY_CAP.toLocaleString("en-IN")}
          </Text>
        </View>

        <View style={[styles.resultRow, styles.divider]}>
          <Text style={styles.resTotalLabel}>Total Statutory Deduction:</Text>
          <Text style={styles.resTotalVal}>
            ₹{result.optimized.totalDeduction.toLocaleString("en-IN")} / ₹
            {MAX_COMBINED_SHELTER.toLocaleString("en-IN")}
          </Text>
        </View>

        {result.additionalTaxSaved > 0 ? (
          <View style={styles.bonusBanner}>
            <Text style={styles.bonusBannerTitle}>
              🎉 Reallocation Unlocked ₹{result.additionalDeductionUnlocked.toLocaleString("en-IN")}{" "}
              Extra Deduction!
            </Text>
            <Text style={styles.bonusBannerSub}>
              Tax Saved: ₹{result.additionalTaxSaved.toLocaleString("en-IN")} vs naive allocation.
            </Text>
          </View>
        ) : (
          <View style={styles.normalBanner}>
            <Text style={styles.normalBannerText}>
              Total Tax Saved: ₹{result.optimized.taxSaved.toLocaleString("en-IN")} (Rate:{" "}
              {result.effectiveTaxRateWithCess.toFixed(1)}%)
            </Text>
          </View>
        )}
      </View>

      <View style={styles.tipsBox}>
        {result.recommendations.map((rec, idx) => (
          <Text key={idx} style={styles.tipText}>
            • {rec}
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
    backgroundColor: "#065f46",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  tagText: {
    color: "#34d399",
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
    marginBottom: 12,
  },
  inputsGrid: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 10,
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
  slabRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 12,
  },
  slabChip: {
    backgroundColor: "#1e293b",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#334155",
  },
  slabChipActive: {
    backgroundColor: "#0284c7",
    borderColor: "#38bdf8",
  },
  slabChipText: {
    color: "#94a3b8",
    fontSize: 11,
    fontWeight: "600",
  },
  slabChipTextActive: {
    color: "#ffffff",
    fontWeight: "700",
  },
  cessLabel: {
    color: "#64748b",
    fontSize: 10,
    fontStyle: "italic",
    marginLeft: "auto",
  },
  resultsContainer: {
    backgroundColor: "#1e293b",
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
  },
  resultRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginVertical: 3,
  },
  divider: {
    borderTopWidth: 1,
    borderTopColor: "#334155",
    paddingTop: 6,
    marginTop: 6,
  },
  resLabel: {
    color: "#94a3b8",
    fontSize: 12,
  },
  resValHighlight: {
    color: "#38bdf8",
    fontSize: 12,
    fontWeight: "700",
  },
  resTotalLabel: {
    color: "#f8fafc",
    fontSize: 13,
    fontWeight: "700",
  },
  resTotalVal: {
    color: "#4ade80",
    fontSize: 14,
    fontWeight: "800",
  },
  bonusBanner: {
    backgroundColor: "#064e3b",
    borderRadius: 8,
    padding: 8,
    marginTop: 8,
    borderLeftWidth: 3,
    borderLeftColor: "#34d399",
  },
  bonusBannerTitle: {
    color: "#a7f3d0",
    fontSize: 12,
    fontWeight: "700",
  },
  bonusBannerSub: {
    color: "#6ee7b7",
    fontSize: 11,
    marginTop: 2,
  },
  normalBanner: {
    backgroundColor: "#0f172a",
    borderRadius: 8,
    padding: 8,
    marginTop: 8,
  },
  normalBannerText: {
    color: "#94a3b8",
    fontSize: 11,
    textAlign: "center",
  },
  tipsBox: {
    backgroundColor: "#090d16",
    borderRadius: 8,
    padding: 8,
  },
  tipText: {
    color: "#cbd5e1",
    fontSize: 11,
    lineHeight: 16,
    marginVertical: 1,
  },
});

