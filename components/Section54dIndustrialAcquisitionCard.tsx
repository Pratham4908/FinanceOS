import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, Switch } from "react-native";
import { calculateSection54dExemption } from "@/lib/section54dIndustrialAcquisitionRules";

export function Section54dIndustrialAcquisitionCard() {
  const [gainsInput, setGainsInput] = useState<string>("5000000");
  const [reinvestInput, setReinvestInput] = useState<string>("3500000");
  const [cgasInput, setCgasInput] = useState<string>("1500000");
  const [usageMonthsInput, setUsageMonthsInput] = useState<string>("36");
  const [isCompulsory, setIsCompulsory] = useState<boolean>(true);

  const totalCapitalGains = parseFloat(gainsInput) || 0;
  const reinvestmentInLandBuilding = parseFloat(reinvestInput) || 0;
  const cgasDeposit = parseFloat(cgasInput) || 0;
  const monthsOfUsage = parseInt(usageMonthsInput, 10) || 36;

  const result = calculateSection54dExemption({
    isCompulsoryAcquisitionByGovernment: isCompulsory,
    monthsOfPriorIndustrialUsage: monthsOfUsage,
    totalCapitalGainsFromAcquisition: totalCapitalGains,
    reinvestmentInNewIndustrialLandBuilding: reinvestmentInLandBuilding,
    depositedInCapitalGainsAccountScheme: cgasDeposit,
  });

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 328 • SEC 54D</Text>
        </View>
        <Text style={styles.headerSubtitle}>Industrial Reinvestment</Text>
      </View>

      <Text style={styles.title}>Industrial Land Compulsory Acquisition Exemption</Text>
      <Text style={styles.description}>
        100% Capital gains tax exemption on compulsory acquisition of industrial land or buildings.
        Requires 2 years prior industrial business usage and reinvestment in new industrial assets within 3 years.
      </Text>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Capital Gains Realized (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={gainsInput}
            onChangeText={setGainsInput}
            placeholder="5000000"
            placeholderTextColor="#64748b"
          />
        </View>

        <View style={styles.inputCol}>
          <Text style={styles.label}>Prior Usage (Months)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={usageMonthsInput}
            onChangeText={setUsageMonthsInput}
            placeholder="36"
            placeholderTextColor="#64748b"
          />
        </View>
      </View>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>New Land/Building Reinvest (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={reinvestInput}
            onChangeText={setReinvestInput}
            placeholder="3500000"
            placeholderTextColor="#64748b"
          />
        </View>

        <View style={styles.inputCol}>
          <Text style={styles.label}>CGAS Deposit Before ITR (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={cgasInput}
            onChangeText={setCgasInput}
            placeholder="1500000"
            placeholderTextColor="#64748b"
          />
        </View>
      </View>

      <View style={styles.switchRow}>
        <View style={styles.switchCol}>
          <Text style={styles.switchLabel}>Compulsory Statutory Acquisition?</Text>
          <Text style={styles.switchSublabel}>Voluntary sales are statutorily disqualified</Text>
        </View>
        <Switch
          value={isCompulsory}
          onValueChange={setIsCompulsory}
          trackColor={{ false: "#334155", true: "#10b981" }}
          thumbColor="#ffffff"
        />
      </View>

      <View style={[styles.resultCard, result.isEligible ? styles.eligibleBg : styles.ineligibleBg]}>
        <View style={styles.resultHeader}>
          <Text style={styles.resultStatus}>
            {result.isEligible
              ? result.is100PercentExempt
                ? "100% CAPITAL GAINS EXEMPT"
                : "PARTIAL EXEMPTION APPROVED"
              : "EXEMPTION DISQUALIFIED"}
          </Text>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Exempt Capital Gain</Text>
            <Text style={[styles.statValue, { color: "#10b981" }]}>
              ₹{result.exemptCapitalGain.toLocaleString("en-IN")}
            </Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Taxable Capital Gain</Text>
            <Text style={[styles.statValue, { color: result.taxableCapitalGain > 0 ? "#f59e0b" : "#38bdf8" }]}>
              ₹{result.taxableCapitalGain.toLocaleString("en-IN")}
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
    backgroundColor: "rgba(245, 158, 11, 0.15)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "rgba(245, 158, 11, 0.3)",
  },
  tagText: {
    color: "#f59e0b",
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
