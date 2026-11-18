import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, Switch, TouchableOpacity } from "react-native";
import { calculatePosaExemptionAndShelter } from "@/lib/posaSection10_15ExemptionRules";

export function PosaSection10_15ExemptionCard() {
  const [posaInput, setPosaInput] = useState<string>("8500");
  const [bankInput, setBankInput] = useState<string>("7000");
  const [ageInput, setAgeInput] = useState<string>("42");
  const [isJoint, setIsJoint] = useState<boolean>(true);
  const [isResident, setIsResident] = useState<boolean>(true);

  const posaInterest = parseFloat(posaInput) || 0;
  const bankInterest = parseFloat(bankInput) || 0;
  const age = parseInt(ageInput, 10) || 40;

  const result = calculatePosaExemptionAndShelter({
    accountType: isJoint ? "JOINT" : "INDIVIDUAL",
    totalPosaInterestEarned: posaInterest,
    bankSavingsInterestEarned: bankInterest,
    taxpayerAge: age,
    isResident,
    marginalTaxRate: 0.3,
  });

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 324 • SEC 10(15)(i)</Text>
        </View>
        <Text style={styles.headerSubtitle}>₹3.5k / ₹7k Post Office Shield</Text>
      </View>

      <Text style={styles.title}>Post Office Savings Dual Tax Exemption</Text>
      <Text style={styles.description}>
        Post Office Savings Account (POSA) interest is 100% tax-free up to ₹3,500 (single) or ₹7,000 (joint) under
        Section 10(15)(i). The residual interest is still eligible for deduction under Section 80TTA/80TTB.
      </Text>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>POSA Interest (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={posaInput}
            onChangeText={setPosaInput}
            placeholder="8500"
            placeholderTextColor="#64748b"
          />
        </View>

        <View style={styles.inputCol}>
          <Text style={styles.label}>Bank Savings Interest (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={bankInput}
            onChangeText={setBankInput}
            placeholder="7000"
            placeholderTextColor="#64748b"
          />
        </View>
      </View>

      <View style={styles.switchRow}>
        <View style={styles.switchCol}>
          <Text style={styles.switchLabel}>Joint Post Office Account?</Text>
          <Text style={styles.switchSublabel}>₹7,000 limit for Joint; ₹3,500 for Individual</Text>
        </View>
        <Switch
          value={isJoint}
          onValueChange={setIsJoint}
          trackColor={{ false: "#334155", true: "#0ea5e9" }}
          thumbColor="#ffffff"
        />
      </View>

      <View style={[styles.resultCard, styles.posaBg]}>
        <View style={styles.resultHeader}>
          <Text style={styles.resultStatus}>
            DUAL ARBITRAGE: SEC 10(15)(i) + SEC {result.section80Applied}
          </Text>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Sec 10(15)(i) Direct Exemption</Text>
            <Text style={[styles.statValue, { color: "#10b981" }]}>
              ₹{result.section10_15_ExemptAmount.toLocaleString("en-IN")}
            </Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Sec {result.section80Applied} Secondary Deduction</Text>
            <Text style={[styles.statValue, { color: "#0ea5e9" }]}>
              ₹{result.section80DeductionAmount.toLocaleString("en-IN")}
            </Text>
          </View>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Total Tax-Free Interest</Text>
            <Text style={[styles.statValue, { color: "#38bdf8" }]}>
              ₹{result.totalTaxFreeInterest.toLocaleString("en-IN")}
            </Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Taxable Remaining</Text>
            <Text style={[styles.statValue, { color: result.taxableInterestRemaining > 0 ? "#f59e0b" : "#6ee7b7" }]}>
              ₹{result.taxableInterestRemaining.toLocaleString("en-IN")}
            </Text>
          </View>
        </View>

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
    backgroundColor: "rgba(14, 165, 233, 0.15)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "rgba(14, 165, 233, 0.3)",
  },
  tagText: {
    color: "#38bdf8",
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
  posaBg: {
    backgroundColor: "rgba(14, 165, 233, 0.08)",
    borderColor: "rgba(14, 165, 233, 0.3)",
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
