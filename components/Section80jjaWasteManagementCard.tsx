import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, Switch, TouchableOpacity } from "react-native";
import {
  calculateSection80jjaDeduction,
  WasteProcessingOutput,
} from "@/lib/section80jjaWasteManagementRules";

export function Section80jjaWasteManagementCard() {
  const [profitsInput, setProfitsInput] = useState<string>("3000000");
  const [gtiInput, setGtiInput] = useState<string>("4500000");
  const [yearsInput, setYearsInput] = useState<string>("2");
  const [outputCategory, setOutputCategory] = useState<WasteProcessingOutput>("BIO_GAS");
  const [isBiodegradable, setIsBiodegradable] = useState<boolean>(true);

  const netProfitsFromWaste = parseFloat(profitsInput) || 0;
  const grossTotalIncome = parseFloat(gtiInput) || 0;
  const yearsSinceCommencement = parseInt(yearsInput, 10) || 2;

  const result = calculateSection80jjaDeduction({
    outputCategory,
    isFeedstockBiodegradable: isBiodegradable,
    yearsSinceBusinessCommencement: yearsSinceCommencement,
    netProfitsFromWasteBusiness: netProfitsFromWaste,
    grossTotalIncome,
    taxSlabRate: 0.25,
  });

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 331 • SEC 80JJA</Text>
        </View>
        <Text style={styles.headerSubtitle}>100% Green Tax Holiday</Text>
      </View>

      <Text style={styles.title}>Biodegradable Waste Processing 100% Holiday</Text>
      <Text style={styles.description}>
        100% tax deduction for 5 consecutive assessment years on profits derived from processing bio-degradable waste
        for generating power, bio-fertilizers, bio-gas, or fuel briquettes. Plastics and e-waste strictly excluded.
      </Text>

      <View style={styles.typeSelectorRow}>
        <Text style={styles.label}>Eligible Green Processing Output</Text>
        <View style={styles.typeButtons}>
          <TouchableOpacity
            style={[styles.typeBtn, outputCategory === "BIO_GAS" && styles.typeBtnActive]}
            onPress={() => setOutputCategory("BIO_GAS")}
          >
            <Text style={[styles.typeBtnText, outputCategory === "BIO_GAS" && styles.typeBtnTextActive]}>
              Bio-Gas / CNG
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.typeBtn, outputCategory === "POWER_GENERATION" && styles.typeBtnActive]}
            onPress={() => setOutputCategory("POWER_GENERATION")}
          >
            <Text
              style={[
                styles.typeBtnText,
                outputCategory === "POWER_GENERATION" && styles.typeBtnTextActive,
              ]}
            >
              Power Gen
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.typeBtn, outputCategory === "BIO_FERTILIZER_OR_PESTICIDE" && styles.typeBtnActive]}
            onPress={() => setOutputCategory("BIO_FERTILIZER_OR_PESTICIDE")}
          >
            <Text
              style={[
                styles.typeBtnText,
                outputCategory === "BIO_FERTILIZER_OR_PESTICIDE" && styles.typeBtnTextActive,
              ]}
            >
              Bio-Fertilizer
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Net Business Profits (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={profitsInput}
            onChangeText={setProfitsInput}
            placeholder="3000000"
            placeholderTextColor="#64748b"
          />
        </View>

        <View style={styles.inputCol}>
          <Text style={styles.label}>Assessment Year Since Start</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={yearsInput}
            onChangeText={setYearsInput}
            placeholder="2"
            placeholderTextColor="#64748b"
          />
        </View>
      </View>

      <View style={styles.switchRow}>
        <View style={styles.switchCol}>
          <Text style={styles.switchLabel}>100% Bio-degradable Feedstock?</Text>
          <Text style={styles.switchSublabel}>Inorganic, hazardous, or plastic waste barred</Text>
        </View>
        <Switch
          value={isBiodegradable}
          onValueChange={setIsBiodegradable}
          trackColor={{ false: "#334155", true: "#10b981" }}
          thumbColor="#ffffff"
        />
      </View>

      <View style={[styles.resultCard, result.isEligible ? styles.eligibleBg : styles.ineligibleBg]}>
        <View style={styles.resultHeader}>
          <Text style={styles.resultStatus}>
            {result.isEligible ? "100% PROFIT DEDUCTION APPROVED" : "DEDUCTION DISQUALIFIED"}
          </Text>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Deductible Profits</Text>
            <Text style={[styles.statValue, { color: "#10b981" }]}>
              ₹{result.deductibleAmount.toLocaleString("en-IN")}
            </Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Tax Saved (25% + Cess)</Text>
            <Text style={[styles.statValue, { color: "#38bdf8" }]}>
              ₹{result.taxSaved.toLocaleString("en-IN")}
            </Text>
          </View>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Tax Holiday Window Left</Text>
            <Text style={[styles.statValue, { color: "#e2e8f0" }]}>
              {result.consecutiveYearsRemaining} of 5 Years
            </Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Remaining Taxable Income</Text>
            <Text style={[styles.statValue, { color: result.remainingTaxableIncome > 0 ? "#f59e0b" : "#6ee7b7" }]}>
              ₹{result.remainingTaxableIncome.toLocaleString("en-IN")}
            </Text>
          </View>
        </View>

        {result.disqualificationReason ? (
          <View style={styles.warningBox}>
            <Text style={styles.warningText}>{result.disqualificationReason}</Text>
          </View>
        ) : null}

        <View style={styles.notesContainer}>
          {result.notes.map((note, idx) => (
            <Text key={idx} style={styles.noteItem}>
              • {note}
            </Text>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#1e293b",
    borderRadius: 16,
    padding: 20,
    marginVertical: 12,
    borderWidth: 1,
    borderColor: "#334155",
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  tag: {
    backgroundColor: "rgba(16, 185, 129, 0.15)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "rgba(16, 185, 129, 0.3)",
  },
  tagText: {
    color: "#10b981",
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  headerSubtitle: {
    color: "#94a3b8",
    fontSize: 12,
    fontWeight: "500",
  },
  title: {
    fontSize: 18,
    fontWeight: "700",
    color: "#f8fafc",
    marginBottom: 6,
  },
  description: {
    fontSize: 13,
    color: "#94a3b8",
    lineHeight: 18,
    marginBottom: 16,
  },
  typeSelectorRow: {
    marginBottom: 12,
  },
  typeButtons: {
    flexDirection: "row",
    gap: 8,
    marginTop: 4,
  },
  typeBtn: {
    flex: 1,
    backgroundColor: "#0f172a",
    borderWidth: 1,
    borderColor: "#334155",
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: "center",
  },
  typeBtnActive: {
    borderColor: "#10b981",
    backgroundColor: "rgba(16, 185, 129, 0.12)",
  },
  typeBtnText: {
    fontSize: 11,
    color: "#94a3b8",
    fontWeight: "600",
  },
  typeBtnTextActive: {
    color: "#10b981",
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
    fontSize: 12,
    fontWeight: "600",
    color: "#cbd5e1",
    marginBottom: 6,
  },
  input: {
    backgroundColor: "#0f172a",
    borderWidth: 1,
    borderColor: "#334155",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    color: "#f8fafc",
    fontSize: 14,
  },
  switchRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 10,
    borderTopWidth: 1,
    borderColor: "#334155",
  },
  switchCol: {
    flex: 1,
    paddingRight: 10,
  },
  switchLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: "#f1f5f9",
  },
  switchSublabel: {
    fontSize: 11,
    color: "#64748b",
    marginTop: 2,
  },
  resultCard: {
    borderRadius: 12,
    padding: 16,
    marginTop: 16,
    borderWidth: 1,
  },
  eligibleBg: {
    backgroundColor: "rgba(16, 185, 129, 0.08)",
    borderColor: "rgba(16, 185, 129, 0.3)",
  },
  ineligibleBg: {
    backgroundColor: "rgba(239, 68, 68, 0.08)",
    borderColor: "rgba(239, 68, 68, 0.3)",
  },
  resultHeader: {
    marginBottom: 12,
  },
  resultStatus: {
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 0.5,
    color: "#f8fafc",
  },
  statsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  statBox: {
    flex: 1,
  },
  statLabel: {
    fontSize: 11,
    color: "#94a3b8",
    marginBottom: 2,
  },
  statValue: {
    fontSize: 18,
    fontWeight: "700",
  },
  warningBox: {
    backgroundColor: "rgba(239, 68, 68, 0.15)",
    padding: 10,
    borderRadius: 8,
    marginBottom: 10,
  },
  warningText: {
    color: "#fca5a5",
    fontSize: 12,
    lineHeight: 16,
  },
  notesContainer: {
    borderTopWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    paddingTop: 8,
  },
  noteItem: {
    fontSize: 12,
    color: "#cbd5e1",
    lineHeight: 18,
    marginTop: 2,
  },
});
