import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from "react-native";
import {
  calculateSection194lbcWithholding,
  InvestorEntityType,
} from "@/lib/section194lbcSecuritisationTrustRules";

export function Section194lbcSecuritisationTrustCard() {
  const [distributionInput, setDistributionInput] = useState<string>("200000"); // 2 Lakhs
  const [investorType, setInvestorType] = useState<InvestorEntityType>("RESIDENT_INDIVIDUAL_OR_HUF");

  const grossDistributionAmount = parseFloat(distributionInput) || 0;

  const result = calculateSection194lbcWithholding({
    investorType,
    grossDistributionAmount,
    investorHasValidPan: true,
  });

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 357 • SEC 194-LBC</Text>
        </View>
        <Text style={styles.headerSubtitle}>Securitisation Trust TDS</Text>
      </View>

      <Text style={styles.title}>Sec 194-LBC Securitisation Trust Distribution TDS</Text>
      <Text style={styles.description}>
        Mandatory withholding tax on Pass-Through Certificate (PTC) distributions: 25% for Resident Individuals/HUFs, 30% for
        Domestic Companies, and 41.6% for Foreign Companies. Zero de minimis threshold.
      </Text>

      {/* Investor Type Grid */}
      <View style={styles.tabRow}>
        <TouchableOpacity
          style={[styles.tabBtn, investorType === "RESIDENT_INDIVIDUAL_OR_HUF" && styles.tabBtnActive]}
          onPress={() => setInvestorType("RESIDENT_INDIVIDUAL_OR_HUF")}
        >
          <Text
            style={[styles.tabText, investorType === "RESIDENT_INDIVIDUAL_OR_HUF" && styles.tabTextActive]}
          >
            Individual / HUF (25%)
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabBtn, investorType === "RESIDENT_COMPANY_OR_FIRM" && styles.tabBtnActive]}
          onPress={() => setInvestorType("RESIDENT_COMPANY_OR_FIRM")}
        >
          <Text
            style={[styles.tabText, investorType === "RESIDENT_COMPANY_OR_FIRM" && styles.tabTextActive]}
          >
            Company / Firm (30%)
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabBtn, investorType === "FOREIGN_COMPANY" && styles.tabBtnActive]}
          onPress={() => setInvestorType("FOREIGN_COMPANY")}
        >
          <Text style={[styles.tabText, investorType === "FOREIGN_COMPANY" && styles.tabTextActive]}>
            Foreign Co (41.6%)
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.singleInputRow}>
        <Text style={styles.label}>Gross PTC Income Distribution (₹)</Text>
        <TextInput
          style={styles.input}
          keyboardType="numeric"
          value={distributionInput}
          onChangeText={setDistributionInput}
          placeholder="200000"
          placeholderTextColor="#71717A"
        />
      </View>

      <View style={styles.kpiContainer}>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>Withholding Rate</Text>
          <Text style={styles.kpiValueGreen}>{result.effectiveWithholdingRatePercent}%</Text>
          <Text style={styles.kpiSub}>Under Section 194LBC</Text>
        </View>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>TDS Deductible</Text>
          <Text style={styles.kpiValueGreen}>₹{result.tdsDeductible.toLocaleString("en-IN")}</Text>
          <Text style={styles.kpiSub}>{result.statutoryWithholdingForm} Return</Text>
        </View>
      </View>

      <View style={styles.kpiContainer}>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>Net Disbursed to Investor</Text>
          <Text style={styles.kpiValue}>₹{result.netDistributionDisbursed.toLocaleString("en-IN")}</Text>
          <Text style={styles.kpiSub}>Post-TDS Payout</Text>
        </View>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>Gross Distribution</Text>
          <Text style={styles.kpiValue}>₹{result.grossDistribution.toLocaleString("en-IN")}</Text>
          <Text style={styles.kpiSub}>Zero Exemption Floor</Text>
        </View>
      </View>

      <View style={styles.notesSection}>
        {result.notes.map((note: string, index: number) => (
          <Text key={index} style={styles.noteLine}>
            • {note}
          </Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#18181B",
    borderRadius: 16,
    padding: 20,
    marginVertical: 12,
    borderWidth: 1,
    borderColor: "#27272A",
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  tag: {
    backgroundColor: "rgba(245, 158, 11, 0.15)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(245, 158, 11, 0.3)",
  },
  tagText: {
    color: "#FBBF24",
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  headerSubtitle: {
    color: "#A1A1AA",
    fontSize: 12,
    fontWeight: "500",
  },
  title: {
    color: "#FAFAFA",
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 6,
  },
  description: {
    color: "#A1A1AA",
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 16,
  },
  tabRow: {
    flexDirection: "row",
    gap: 6,
    marginBottom: 12,
  },
  tabBtn: {
    flex: 1,
    backgroundColor: "#27272A",
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 4,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#3F3F46",
  },
  tabBtnActive: {
    backgroundColor: "rgba(245, 158, 11, 0.15)",
    borderColor: "#F59E0B",
  },
  tabText: {
    color: "#A1A1AA",
    fontSize: 10,
    fontWeight: "600",
    textAlign: "center",
  },
  tabTextActive: {
    color: "#FBBF24",
    fontWeight: "700",
  },
  singleInputRow: {
    marginBottom: 12,
  },
  label: {
    color: "#D4D4D8",
    fontSize: 12,
    fontWeight: "600",
    marginBottom: 6,
  },
  input: {
    backgroundColor: "#27272A",
    borderRadius: 8,
    color: "#FAFAFA",
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 14,
    borderWidth: 1,
    borderColor: "#3F3F46",
  },
  kpiContainer: {
    flexDirection: "row",
    gap: 12,
    marginVertical: 6,
  },
  kpiBox: {
    flex: 1,
    backgroundColor: "#27272A",
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: "#3F3F46",
  },
  kpiLabel: {
    color: "#A1A1AA",
    fontSize: 11,
    fontWeight: "600",
    textTransform: "uppercase",
    marginBottom: 4,
  },
  kpiValue: {
    color: "#FAFAFA",
    fontSize: 17,
    fontWeight: "700",
    marginBottom: 2,
  },
  kpiValueGreen: {
    color: "#34D399",
    fontSize: 17,
    fontWeight: "700",
    marginBottom: 2,
  },
  kpiSub: {
    color: "#71717A",
    fontSize: 11,
  },
  notesSection: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: "#27272A",
  },
  noteLine: {
    color: "#9CA3AF",
    fontSize: 11,
    lineHeight: 16,
    marginVertical: 2,
  },
});
