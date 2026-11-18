import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from "react-native";
import {
  calculateNpsSection80ccdOptimization,
  EmploymentType,
  TaxRegimeChoice,
} from "@/lib/npsSection80ccdOptimizerRules";

export function NpsSection80ccdOptimizerCard() {
  const [basicSalaryInput, setBasicSalaryInput] = useState<string>("1200000"); // 12 Lakhs
  const [gtiInput, setGtiInput] = useState<string>("1800000"); // 18 Lakhs
  const [other80cInput, setOther80cInput] = useState<string>("100000"); // 1 Lakh
  const [empContribInput, setEmpContribInput] = useState<string>("90000");
  const [employerContribInput, setEmployerContribInput] = useState<string>("120000");
  const [taxRateInput, setTaxRateInput] = useState<string>("30");

  const [employmentType, setEmploymentType] = useState<EmploymentType>("SALARIED_PRIVATE");
  const [regime, setRegime] = useState<TaxRegimeChoice>("OLD_REGIME");

  const basicSalaryPlusDa = parseFloat(basicSalaryInput) || 0;
  const grossTotalIncome = parseFloat(gtiInput) || 0;
  const existingOther80cInvestments = parseFloat(other80cInput) || 0;
  const employeeNpsContribution = parseFloat(empContribInput) || 0;
  const employerNpsContribution = parseFloat(employerContribInput) || 0;
  const marginalTaxBracketPercent = parseFloat(taxRateInput) || 30;

  const result = calculateNpsSection80ccdOptimization({
    employmentType,
    taxRegime: regime,
    basicSalaryPlusDa,
    grossTotalIncome,
    existingOther80cInvestments,
    employeeNpsContribution,
    employerNpsContribution,
    marginalTaxBracketPercent,
  });

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 347 • NPS 80CCD</Text>
        </View>
        <Text style={styles.headerSubtitle}>80C vs 80CCD(1B) vs 80CCD(2)</Text>
      </View>

      <Text style={styles.title}>NPS Three-Tier Deduction & Budget 2024 Optimizer</Text>
      <Text style={styles.description}>
        Optimizes allocation across ₹50k exclusive 80CCD(1B) window, ₹1.5L aggregate 80CCE ceiling, and Budget 2024 private
        sector 14% corporate deduction under Section 80CCD(2).
      </Text>

      {/* Regime Toggle */}
      <View style={styles.tabRow}>
        <TouchableOpacity
          style={[styles.tabBtn, regime === "OLD_REGIME" && styles.tabBtnActive]}
          onPress={() => setRegime("OLD_REGIME")}
        >
          <Text style={[styles.tabText, regime === "OLD_REGIME" && styles.tabTextActive]}>
            Old Tax Regime (All 3 Tiers)
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabBtn, regime === "NEW_REGIME_115BAC" && styles.tabBtnActive]}
          onPress={() => setRegime("NEW_REGIME_115BAC")}
        >
          <Text style={[styles.tabText, regime === "NEW_REGIME_115BAC" && styles.tabTextActive]}>
            New Regime (80CCD(2) 14% Parity)
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Basic + DA Salary (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={basicSalaryInput}
            onChangeText={setBasicSalaryInput}
            placeholder="1200000"
            placeholderTextColor="#71717A"
          />
        </View>

        <View style={styles.inputCol}>
          <Text style={styles.label}>Employee NPS Deposit (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={empContribInput}
            onChangeText={setEmpContribInput}
            placeholder="90000"
            placeholderTextColor="#71717A"
          />
        </View>
      </View>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Employer NPS Co. Share (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={employerContribInput}
            onChangeText={setEmployerContribInput}
            placeholder="120000"
            placeholderTextColor="#71717A"
          />
        </View>

        <View style={styles.inputCol}>
          <Text style={styles.label}>Other 80C Claimed (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={other80cInput}
            onChangeText={setOther80cInput}
            placeholder="100000"
            placeholderTextColor="#71717A"
          />
        </View>
      </View>

      <View style={styles.kpiContainer}>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>Total NPS Deductions</Text>
          <Text style={styles.kpiValueGreen}>₹{result.totalNpsDeductionsClaimed.toLocaleString("en-IN")}</Text>
          <Text style={styles.kpiSub}>Tax Saved: ₹{result.annualTaxSaved.toLocaleString("en-IN")}</Text>
        </View>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>Employer 80CCD(2)</Text>
          <Text style={styles.kpiValue}>₹{result.section80ccd2Allowed.toLocaleString("en-IN")}</Text>
          <Text style={styles.kpiSub}>{result.employerContributionCapPercent}% Statutory Cap</Text>
        </View>
      </View>

      <View style={styles.kpiContainer}>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>Sec 80CCD(1B) (Exclusive)</Text>
          <Text style={styles.kpiValueGreen}>₹{result.section80ccd1bAllowed.toLocaleString("en-IN")}</Text>
          <Text style={styles.kpiSub}>Outside ₹1.5L 80C Cap</Text>
        </View>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>Sec 80CCD(1) (80CCE Cap)</Text>
          <Text style={styles.kpiValue}>₹{result.section80ccd1Allowed.toLocaleString("en-IN")}</Text>
          <Text style={styles.kpiSub}>Within 10% Salary Cap</Text>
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
    backgroundColor: "rgba(59, 130, 246, 0.15)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(59, 130, 246, 0.3)",
  },
  tagText: {
    color: "#60A5FA",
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
    gap: 8,
    marginBottom: 12,
  },
  tabBtn: {
    flex: 1,
    backgroundColor: "#27272A",
    borderRadius: 8,
    paddingVertical: 8,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#3F3F46",
  },
  tabBtnActive: {
    backgroundColor: "rgba(59, 130, 246, 0.15)",
    borderColor: "#3B82F6",
  },
  tabText: {
    color: "#A1A1AA",
    fontSize: 11,
    fontWeight: "600",
    textAlign: "center",
  },
  tabTextActive: {
    color: "#60A5FA",
    fontWeight: "700",
  },
  inputsGrid: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 12,
  },
  inputCol: {
    flex: 1,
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
