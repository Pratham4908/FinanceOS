import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from "react-native";
import {
  calculatePoliticalDonationDeduction,
  ContributorEntity,
} from "@/lib/section80ggb80ggcPoliticalDonationRules";

export function Section80ggb80ggcPoliticalDonationCard() {
  const [donationInput, setDonationInput] = useState<string>("100000");
  const [gtiInput, setGtiInput] = useState<string>("1800000");
  const [companyAgeInput, setCompanyAgeInput] = useState<string>("5");
  const [entity, setEntity] = useState<ContributorEntity>("INDIVIDUAL");
  const [paymentMode, setPaymentMode] = useState<
    "UPI_ONLINE_BANKING" | "NEFT_RTGS" | "ACCOUNT_PAYEE_CHEQUE" | "CASH"
  >("UPI_ONLINE_BANKING");
  const [recipient, setRecipient] = useState<
    "REGISTERED_POLITICAL_PARTY_SEC_29A" | "APPROVED_ELECTORAL_TRUST" | "UNREGISTERED_POLITICAL_GROUP"
  >("REGISTERED_POLITICAL_PARTY_SEC_29A");

  const donationAmount = parseFloat(donationInput) || 0;
  const grossTotalIncome = parseFloat(gtiInput) || 0;
  const companyYears = parseInt(companyAgeInput, 10) || 5;

  const result = calculatePoliticalDonationDeduction({
    contributorEntity: entity,
    companyYearsInExistence: companyYears,
    recipientType: recipient,
    donationAmount,
    paymentMode,
    grossTotalIncome,
  });

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 322 • SEC 80GGB/80GGC</Text>
        </View>
        <Text style={styles.headerSubtitle}>100% Tax Deduction</Text>
      </View>

      <Text style={styles.title}>Political Party & Electoral Trust Shield</Text>
      <Text style={styles.description}>
        100% tax deduction under Section 80GGC (Individuals/HUFs/LLPs) or Section 80GGB (Indian Companies).
        Cash donations carry strict ZERO tax deduction under statutory provisos; bank/digital mode mandatory.
      </Text>

      <View style={styles.selectorRow}>
        <Text style={styles.label}>Contributor Entity</Text>
        <View style={styles.buttonsRow}>
          <TouchableOpacity
            style={[styles.btn, entity === "INDIVIDUAL" && styles.btnActive]}
            onPress={() => setEntity("INDIVIDUAL")}
          >
            <Text style={[styles.btnText, entity === "INDIVIDUAL" && styles.btnTextActive]}>
              Individual / HUF
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.btn, entity === "INDIAN_COMPANY" && styles.btnActive]}
            onPress={() => setEntity("INDIAN_COMPANY")}
          >
            <Text style={[styles.btnText, entity === "INDIAN_COMPANY" && styles.btnTextActive]}>
              Indian Company
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Contribution Amount (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={donationInput}
            onChangeText={setDonationInput}
            placeholder="100000"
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
            placeholder="1800000"
            placeholderTextColor="#64748b"
          />
        </View>
      </View>

      <View style={styles.selectorRow}>
        <Text style={styles.label}>Payment Channel</Text>
        <View style={styles.buttonsRow}>
          <TouchableOpacity
            style={[styles.btn, paymentMode === "UPI_ONLINE_BANKING" && styles.btnActive]}
            onPress={() => setPaymentMode("UPI_ONLINE_BANKING")}
          >
            <Text style={[styles.btnText, paymentMode === "UPI_ONLINE_BANKING" && styles.btnTextActive]}>
              UPI / Netbank
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.btn, paymentMode === "NEFT_RTGS" && styles.btnActive]}
            onPress={() => setPaymentMode("NEFT_RTGS")}
          >
            <Text style={[styles.btnText, paymentMode === "NEFT_RTGS" && styles.btnTextActive]}>
              RTGS / NEFT
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.btn, paymentMode === "CASH" && styles.btnActive]}
            onPress={() => setPaymentMode("CASH")}
          >
            <Text style={[styles.btnText, paymentMode === "CASH" && styles.btnTextActive]}>
              Cash (Barred)
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={[styles.resultCard, result.isEligible ? styles.eligibleBg : styles.ineligibleBg]}>
        <View style={styles.resultHeader}>
          <Text style={styles.resultStatus}>
            {result.isEligible
              ? `ELIGIBLE UNDER SECTION ${result.governingSection} (100% DEDUCTION)`
              : "ZERO DEDUCTION / DISQUALIFIED"}
          </Text>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Deductible Amount</Text>
            <Text style={[styles.statValue, { color: "#10b981" }]}>
              ₹{result.deductibleAmount.toLocaleString("en-IN")}
            </Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Est. Tax Saved</Text>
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
  selectorRow: {
    marginBottom: 12,
  },
  buttonsRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 4,
  },
  btn: {
    flex: 1,
    backgroundColor: "#0f172a",
    borderWidth: 1,
    borderColor: "#334155",
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: "center",
  },
  btnActive: {
    borderColor: "#10b981",
    backgroundColor: "rgba(16, 185, 129, 0.12)",
  },
  btnText: {
    fontSize: 11,
    color: "#94a3b8",
    fontWeight: "600",
  },
  btnTextActive: {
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
