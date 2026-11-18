import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, Switch, TouchableOpacity } from "react-native";
import {
  calculateSection80ggaDeduction,
  EligibleInstitutionCategory,
} from "@/lib/section80ggaScientificDonationRules";

export function Section80ggaScientificDonationCard() {
  const [donationInput, setDonationInput] = useState<string>("50000");
  const [gtiInput, setGtiInput] = useState<string>("1200000");
  const [hasBusinessIncome, setHasBusinessIncome] = useState<boolean>(false);
  const [isApprovalValid, setIsApprovalValid] = useState<boolean>(true);
  const [paymentMode, setPaymentMode] = useState<
    "ELECTRONIC_CLEARING" | "CASH" | "CHEQUE"
  >("ELECTRONIC_CLEARING");
  const [category, setCategory] = useState<EligibleInstitutionCategory>("SCIENTIFIC_RESEARCH");

  const donationAmount = parseFloat(donationInput) || 0;
  const grossTotalIncome = parseFloat(gtiInput) || 0;

  const result = calculateSection80ggaDeduction({
    hasBusinessIncome,
    institutionCategory: category,
    institutionName: "National Science Research Institute",
    isApprovalValidAtDonationTime: isApprovalValid,
    donationAmount,
    paymentMode,
    grossTotalIncome,
  });

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 316 • SEC 80GGA</Text>
        </View>
        <Text style={styles.headerSubtitle}>100% Tax Shelter</Text>
      </View>

      <Text style={styles.title}>Scientific & Rural Research Donation Engine</Text>
      <Text style={styles.description}>
        100% tax deduction for donations towards scientific research, statistical research, or rural development.
        Strict statutory prohibition on cash donations exceeding ₹2,000, and taxpayers with business income (PGBP) are barred.
      </Text>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Donation Amount (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={donationInput}
            onChangeText={setDonationInput}
            placeholder="50000"
            placeholderTextColor="#64748b"
          />
        </View>

        <View style={styles.inputCol}>
          <Text style={styles.label}>Gross Total Income (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={gtiInput}
            onChangeText={setGtiInput}
            placeholder="1200000"
            placeholderTextColor="#64748b"
          />
        </View>
      </View>

      <View style={styles.paymentRow}>
        <Text style={styles.label}>Payment Channel</Text>
        <View style={styles.modeButtons}>
          <TouchableOpacity
            style={[styles.modeBtn, paymentMode === "ELECTRONIC_CLEARING" && styles.modeBtnActive]}
            onPress={() => setPaymentMode("ELECTRONIC_CLEARING")}
          >
            <Text style={[styles.modeBtnText, paymentMode === "ELECTRONIC_CLEARING" && styles.modeBtnTextActive]}>
              Digital / Netbanking
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.modeBtn, paymentMode === "CHEQUE" && styles.modeBtnActive]}
            onPress={() => setPaymentMode("CHEQUE")}
          >
            <Text style={[styles.modeBtnText, paymentMode === "CHEQUE" && styles.modeBtnTextActive]}>
              Cheque / DD
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.modeBtn, paymentMode === "CASH" && styles.modeBtnActive]}
            onPress={() => setPaymentMode("CASH")}
          >
            <Text style={[styles.modeBtnText, paymentMode === "CASH" && styles.modeBtnTextActive]}>
              Cash (Max ₹2k)
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.switchRow}>
        <View style={styles.switchCol}>
          <Text style={styles.switchLabel}>Has Business Income (PGBP)?</Text>
          <Text style={styles.switchSublabel}>If yes, must claim under Sec 35</Text>
        </View>
        <Switch
          value={hasBusinessIncome}
          onValueChange={setHasBusinessIncome}
          trackColor={{ false: "#334155", true: "#ef4444" }}
          thumbColor="#ffffff"
        />
      </View>

      <View style={styles.switchRow}>
        <View style={styles.switchCol}>
          <Text style={styles.switchLabel}>Valid Section 35/35CCA Approval?</Text>
          <Text style={styles.switchSublabel}>Active approval at time of donation</Text>
        </View>
        <Switch
          value={isApprovalValid}
          onValueChange={setIsApprovalValid}
          trackColor={{ false: "#334155", true: "#10b981" }}
          thumbColor="#ffffff"
        />
      </View>

      <View style={[styles.resultCard, result.isEligible ? styles.eligibleBg : styles.ineligibleBg]}>
        <View style={styles.resultHeader}>
          <Text style={styles.resultStatus}>
            {result.isEligible ? "ELIGIBLE FOR 100% DEDUCTION" : "DISQUALIFIED / 0% DEDUCTION"}
          </Text>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Deductible Under 80GGA</Text>
            <Text style={[styles.statValue, { color: "#10b981" }]}>
              ₹{result.deductibleAmount.toLocaleString("en-IN")}
            </Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Est. Tax Saved (30% + cess)</Text>
            <Text style={[styles.statValue, { color: "#38bdf8" }]}>
              ₹{result.taxSavedAt30Percent.toLocaleString("en-IN")}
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
    marginBottom: 14,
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
  paymentRow: {
    marginBottom: 14,
  },
  modeButtons: {
    flexDirection: "row",
    gap: 8,
    marginTop: 4,
  },
  modeBtn: {
    flex: 1,
    backgroundColor: "#0f172a",
    borderWidth: 1,
    borderColor: "#334155",
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: "center",
  },
  modeBtnActive: {
    borderColor: "#38bdf8",
    backgroundColor: "rgba(56, 189, 248, 0.12)",
  },
  modeBtnText: {
    fontSize: 11,
    color: "#94a3b8",
    fontWeight: "600",
  },
  modeBtnTextActive: {
    color: "#38bdf8",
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
