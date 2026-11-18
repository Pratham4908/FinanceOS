import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, Switch } from "react-native";
import {
  calculateSection80iacDeduction,
  STARTUP_80IAC_TURNOVER_CAP,
} from "@/lib/section80iacStartupRules";

export function Section80iacStartupCard() {
  const [profitsInput, setProfitsInput] = useState<string>("35000000");
  const [turnoverInput, setTurnoverInput] = useState<string>("180000000");
  const [yearsInput, setYearsInput] = useState<string>("4");
  const [isCompanyLlp, setIsCompanyLlp] = useState<boolean>(true);
  const [hasImbCert, setHasImbCert] = useState<boolean>(true);
  const [isChosenBlock, setIsChosenBlock] = useState<boolean>(true);

  const netEligibleProfits = parseFloat(profitsInput) || 0;
  const maxTurnover = parseFloat(turnoverInput) || 0;
  const yearsSinceInc = parseInt(yearsInput, 10) || 4;

  const result = calculateSection80iacDeduction({
    incorporationDateIsWithinEligibleWindow: true,
    isCompanyOrLlp: isCompanyLlp,
    yearsSinceIncorporation: yearsSinceInc,
    isYearWithinChosen3YearBlock: isChosenBlock,
    hasDpiitImbCertificate: hasImbCert,
    maxTurnoverInAnyPreviousYear: maxTurnover,
    netEligibleProfits,
    grossTotalIncome: netEligibleProfits,
    taxSlabRate: 0.25,
  });

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 336 • SEC 80-IAC</Text>
        </View>
        <Text style={styles.headerSubtitle}>100% Start-Up Tax Holiday</Text>
      </View>

      <Text style={styles.title}>DPIIT Start-Up 100% Tax Holiday Engine</Text>
      <Text style={styles.description}>
        100% deduction of profits for 3 consecutive assessment years out of 10 years for eligible start-ups incorporated
        between 01.04.2016 and 31.03.2025. Mandatory DPIIT Inter-Ministerial Board certification and ₹100 Crore turnover cap.
      </Text>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Eligible Net Profits (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={profitsInput}
            onChangeText={setProfitsInput}
            placeholder="35000000"
            placeholderTextColor="#64748b"
          />
        </View>

        <View style={styles.inputCol}>
          <Text style={styles.label}>Max FY Turnover (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={turnoverInput}
            onChangeText={setTurnoverInput}
            placeholder="180000000"
            placeholderTextColor="#64748b"
          />
        </View>
      </View>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Years Since Incorporation (1-10)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={yearsInput}
            onChangeText={setYearsInput}
            placeholder="4"
            placeholderTextColor="#64748b"
          />
        </View>
      </View>

      <View style={styles.switchRow}>
        <View style={styles.switchCol}>
          <Text style={styles.switchLabel}>DPIIT Inter-Ministerial Board Certified?</Text>
          <Text style={styles.switchSublabel}>Form-1 IMB statutory certificate</Text>
        </View>
        <Switch
          value={hasImbCert}
          onValueChange={setHasImbCert}
          trackColor={{ false: "#334155", true: "#10b981" }}
          thumbColor="#ffffff"
        />
      </View>

      <View style={styles.switchRow}>
        <View style={styles.switchCol}>
          <Text style={styles.switchLabel}>Incorporated as Pvt Ltd or LLP?</Text>
          <Text style={styles.switchSublabel}>Proprietorships &amp; partnerships barred</Text>
        </View>
        <Switch
          value={isCompanyLlp}
          onValueChange={setIsCompanyLlp}
          trackColor={{ false: "#334155", true: "#10b981" }}
          thumbColor="#ffffff"
        />
      </View>

      <View style={[styles.resultCard, result.isEligible ? styles.eligibleBg : styles.ineligibleBg]}>
        <View style={styles.resultHeader}>
          <Text style={styles.resultStatus}>
            {result.isEligible ? "100% START-UP TAX HOLIDAY APPROVED" : "HOLIDAY DISQUALIFIED"}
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
