import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, Switch } from "react-native";
import { calculateSection80paTaxHoliday } from "@/lib/section80paProducerCompanyRules";

export function Section80paProducerCompanyCard() {
  const [turnoverInput, setTurnoverInput] = useState<string>("450000000"); // 45 Cr
  const [agriProfitsInput, setAgriProfitsInput] = useState<string>("60000000"); // 6 Cr
  const [otherProfitsInput, setOtherProfitsInput] = useState<string>("5000000"); // 50 Lakhs
  const [yearsInput, setYearsInput] = useState<string>("3");
  const [taxRateInput, setTaxRateInput] = useState<string>("22");
  const [isProducerCo, setIsProducerCo] = useState<boolean>(true);

  const totalTurnoverInPreviousYear = parseFloat(turnoverInput) || 0;
  const eligibleMemberAgriProfits = parseFloat(agriProfitsInput) || 0;
  const nonEligibleOtherBusinessProfits = parseFloat(otherProfitsInput) || 0;
  const yearsSinceCommencement = parseInt(yearsInput, 10) || 3;
  const corporateTaxRatePercent = parseFloat(taxRateInput) || 22;

  const result = calculateSection80paTaxHoliday({
    isProducerCompanyUnderCompaniesAct: isProducerCo,
    totalTurnoverInPreviousYear,
    eligibleMemberAgriProfits,
    nonEligibleOtherBusinessProfits,
    yearsSinceCommencement,
    corporateTaxRatePercent,
  });

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 353 • SEC 80PA</Text>
        </View>
        <Text style={styles.headerSubtitle}>100% FPO Tax Holiday</Text>
      </View>

      <Text style={styles.title}>Sec 80PA Producer Companies 100% Tax Holiday</Text>
      <Text style={styles.description}>
        100% deduction of profits derived by eligible Producer Companies (FPOs) from marketing agricultural produce, seeds, inputs,
        or processing of members' produce. Strict ₹100 Crore turnover cap and 5-year holiday duration.
      </Text>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Total Turnover (₹ &lt; 100 Cr)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={turnoverInput}
            onChangeText={setTurnoverInput}
            placeholder="450000000"
            placeholderTextColor="#71717A"
          />
        </View>

        <View style={styles.inputCol}>
          <Text style={styles.label}>Member Agri Profits (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={agriProfitsInput}
            onChangeText={setAgriProfitsInput}
            placeholder="60000000"
            placeholderTextColor="#71717A"
          />
        </View>
      </View>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Non-Agri Secondary Profits (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={otherProfitsInput}
            onChangeText={setOtherProfitsInput}
            placeholder="5000000"
            placeholderTextColor="#71717A"
          />
        </View>

        <View style={styles.inputCol}>
          <Text style={styles.label}>Years Since Commencement (1-5)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={yearsInput}
            onChangeText={setYearsInput}
            placeholder="3"
            placeholderTextColor="#71717A"
          />
        </View>
      </View>

      <View style={styles.singleToggleRow}>
        <Text style={styles.toggleLabel}>Registered Producer Company under Companies Act</Text>
        <Switch
          value={isProducerCo}
          onValueChange={setIsProducerCo}
          trackColor={{ false: "#27272A", true: "#059669" }}
          thumbColor={isProducerCo ? "#34D399" : "#A1A1AA"}
        />
      </View>

      <View style={styles.kpiContainer}>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>100% Tax-Free Profits</Text>
          <Text style={styles.kpiValueGreen}>₹{result.eligibleProfits100PercentExempt.toLocaleString("en-IN")}</Text>
          <Text style={styles.kpiSub}>Under Section 80PA</Text>
        </View>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>Corporate Tax Saved</Text>
          <Text style={styles.kpiValueGreen}>₹{result.taxSaved.toLocaleString("en-IN")}</Text>
          <Text style={styles.kpiSub}>At {corporateTaxRatePercent}% Concessional Rate</Text>
        </View>
      </View>

      <View style={styles.kpiContainer}>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>Turnover Cap Status</Text>
          <Text style={result.isWithin100CroreTurnoverCap ? styles.kpiValueGreen : styles.kpiValueRed}>
            ₹{(result.totalTurnover / 10000000).toFixed(1)} Cr
          </Text>
          <Text style={styles.kpiSub}>{result.isWithin100CroreTurnoverCap ? "Under ₹100 Cr Cap" : "Exceeded ₹100 Cr"}</Text>
        </View>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>Residual Tax Liability</Text>
          <Text style={styles.kpiValue}>₹{result.effectiveTaxLiability.toLocaleString("en-IN")}</Text>
          <Text style={styles.kpiSub}>On Non-Eligible Business</Text>
        </View>
      </View>

      {result.disqualificationReason ? (
        <View style={styles.alertBox}>
          <Text style={styles.alertText}>{result.disqualificationReason}</Text>
        </View>
      ) : null}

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
    backgroundColor: "rgba(16, 185, 129, 0.15)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(16, 185, 129, 0.3)",
  },
  tagText: {
    color: "#10B981",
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
  singleToggleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#27272A",
    borderRadius: 10,
    padding: 12,
    marginVertical: 6,
  },
  toggleLabel: {
    color: "#E4E4E7",
    fontSize: 13,
    fontWeight: "500",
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
  kpiValueRed: {
    color: "#F87171",
    fontSize: 17,
    fontWeight: "700",
    marginBottom: 2,
  },
  kpiSub: {
    color: "#71717A",
    fontSize: 11,
  },
  alertBox: {
    backgroundColor: "rgba(239, 68, 68, 0.15)",
    borderWidth: 1,
    borderColor: "rgba(239, 68, 68, 0.3)",
    padding: 10,
    borderRadius: 8,
    marginVertical: 8,
  },
  alertText: {
    color: "#F87171",
    fontSize: 12,
    lineHeight: 16,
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
