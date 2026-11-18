import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, Switch, TouchableOpacity } from "react-native";
import {
  calculateSection194eeNssTds,
  NssPayeeType,
} from "@/lib/section194eeNssTdsExemptionRules";

export function Section194eeNssTdsCard() {
  const [payeeType, setPayeeType] = useState<NssPayeeType>("ORIGINAL_DEPOSITOR");
  const [payoutInput, setPayoutInput] = useState<string>("150000"); // 1.5L
  const [hasForm15g, setHasForm15g] = useState<boolean>(false);
  const [hasPan, setHasPan] = useState<boolean>(true);

  const grossNssPayoutAmount = parseFloat(payoutInput) || 0;

  const result = calculateSection194eeNssTds({
    payeeType,
    grossNssPayoutAmount,
    hasSubmittedForm15gOr15h: hasForm15g,
    payeeHasValidPan: hasPan,
    marginalTaxBracketPercent: 30,
  });

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 365 • SEC 194EE</Text>
        </View>
        <Text style={styles.headerSubtitle}>NSS-87 Repayment &amp; Demise Immunity</Text>
      </View>

      <Text style={styles.title}>Sec 194EE NSS Payout 20% TDS &amp; Legal Heir Demise Immunity</Text>
      <Text style={styles.description}>
        Withholding tax compliance engine on National Savings Scheme (NSS-87) closures under Section 194EE and
        Section 80CCA(2)(a). Evaluates ₹2,500 threshold, Form 15G/15H relief, and 100% tax immunity for legal heirs on depositor demise.
      </Text>

      {/* Payee Selection */}
      <Text style={styles.sectionLabel}>PAYEE STATUS</Text>
      <View style={styles.payeeRow}>
        <TouchableOpacity
          style={[styles.payeeBtn, payeeType === "ORIGINAL_DEPOSITOR" && styles.payeeBtnActive]}
          onPress={() => setPayeeType("ORIGINAL_DEPOSITOR")}
        >
          <Text style={[styles.payeeBtnText, payeeType === "ORIGINAL_DEPOSITOR" && styles.payeeBtnTextActive]}>
            Original Depositor (Living)
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.payeeBtn, payeeType === "LEGAL_HEIR_OR_NOMINEE_ON_DEMISE" && styles.payeeBtnActiveDemise]}
          onPress={() => setPayeeType("LEGAL_HEIR_OR_NOMINEE_ON_DEMISE")}
        >
          <Text style={[styles.payeeBtnText, payeeType === "LEGAL_HEIR_OR_NOMINEE_ON_DEMISE" && styles.payeeBtnTextActiveDemise]}>
            Legal Heir / Nominee (Demise)
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.inputContainer}>
        <Text style={styles.label}>Gross NSS Payout (Principal + Interest) (₹)</Text>
        <TextInput
          style={styles.input}
          value={payoutInput}
          onChangeText={setPayoutInput}
          keyboardType="numeric"
          placeholder="150000"
          placeholderTextColor="#64748B"
        />
      </View>

      <View style={styles.switchRow}>
        <View style={styles.switchLabelContainer}>
          <Text style={styles.switchTitle}>Form 15G / Form 15H Submitted</Text>
          <Text style={styles.switchSubtitle}>Nil tax declaration by resident depositor</Text>
        </View>
        <Switch
          value={hasForm15g}
          onValueChange={setHasForm15g}
          thumbColor={hasForm15g ? "#34D399" : "#64748B"}
          trackColor={{ false: "#334155", true: "#059669" }}
        />
      </View>

      <View style={styles.switchRow}>
        <View style={styles.switchLabelContainer}>
          <Text style={styles.switchTitle}>Valid PAN Furnished</Text>
          <Text style={styles.switchSubtitle}>Section 206AA higher withholding protection</Text>
        </View>
        <Switch
          value={hasPan}
          onValueChange={setHasPan}
          thumbColor={hasPan ? "#38BDF8" : "#64748B"}
          trackColor={{ false: "#334155", true: "#0284C7" }}
        />
      </View>

      {/* Metrics */}
      <View style={styles.metricsBox}>
        <View style={styles.metricRow}>
          <Text style={styles.metricLabel}>Applicable Statutory TDS Rate</Text>
          <Text style={[styles.metricValue, { color: result.applicableTdsRatePercent === 0 ? "#34D399" : "#F87171" }]}>
            {result.applicableTdsRatePercent.toFixed(1)}%
          </Text>
        </View>
        <View style={styles.metricRow}>
          <Text style={styles.metricLabel}>Total TDS Deductible</Text>
          <Text style={[styles.metricValue, { color: result.tdsDeductible > 0 ? "#F87171" : "#34D399" }]}>
            ₹{Math.round(result.tdsDeductible).toLocaleString("en-IN")}
          </Text>
        </View>
        <View style={styles.metricRow}>
          <Text style={styles.metricLabel}>Net Payout Disbursed</Text>
          <Text style={[styles.metricValue, { color: "#38BDF8" }]}>
            ₹{Math.round(result.netPayoutToPayee).toLocaleString("en-IN")}
          </Text>
        </View>
        <View style={[styles.metricRow, { borderBottomWidth: 0 }]}>
          <Text style={styles.metricLabel}>100% Tax Immunity Status</Text>
          <Text style={[styles.metricValue, { color: result.is100PercentTaxExemptInHandsOfPayee ? "#34D399" : "#94A3B8" }]}>
            {result.is100PercentTaxExemptInHandsOfPayee ? "100% EXEMPT (Legal Heir Demise)" : "Taxable under Sec 80CCA(2)"}
          </Text>
        </View>
      </View>

      {result.exemptionReason && (
        <View style={styles.successAlert}>
          <Text style={styles.successText}>✓ {result.exemptionReason}</Text>
        </View>
      )}

      {result.notes.map((note: string, idx: number) => (
        <View key={idx} style={styles.noteItem}>
          <Text style={styles.noteBullet}>•</Text>
          <Text style={styles.noteText}>{note}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#1E293B",
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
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
    backgroundColor: "#4C1D95",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  tagText: {
    color: "#C084FC",
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  headerSubtitle: {
    color: "#94A3B8",
    fontSize: 12,
    fontWeight: "500",
  },
  title: {
    color: "#F8FAFC",
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 6,
  },
  description: {
    color: "#94A3B8",
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 16,
  },
  sectionLabel: {
    color: "#64748B",
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  payeeRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 14,
  },
  payeeBtn: {
    flex: 1,
    backgroundColor: "#0F172A",
    borderWidth: 1,
    borderColor: "#334155",
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 6,
    alignItems: "center",
  },
  payeeBtnActive: {
    backgroundColor: "#1E293B",
    borderColor: "#64748B",
  },
  payeeBtnActiveDemise: {
    backgroundColor: "#065F46",
    borderColor: "#10B981",
  },
  payeeBtnText: {
    color: "#94A3B8",
    fontSize: 11,
    fontWeight: "600",
    textAlign: "center",
  },
  payeeBtnTextActive: {
    color: "#F8FAFC",
    fontWeight: "700",
  },
  payeeBtnTextActiveDemise: {
    color: "#6EE7B7",
    fontWeight: "700",
  },
  inputContainer: {
    marginBottom: 12,
  },
  label: {
    color: "#CBD5E1",
    fontSize: 12,
    fontWeight: "600",
    marginBottom: 6,
  },
  input: {
    backgroundColor: "#0F172A",
    borderWidth: 1,
    borderColor: "#334155",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: "#F8FAFC",
    fontSize: 14,
  },
  switchRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#33415520",
  },
  switchLabelContainer: {
    flex: 1,
    paddingRight: 10,
  },
  switchTitle: {
    color: "#F8FAFC",
    fontSize: 13,
    fontWeight: "600",
  },
  switchSubtitle: {
    color: "#64748B",
    fontSize: 11,
    marginTop: 2,
  },
  metricsBox: {
    backgroundColor: "#0F172A",
    borderRadius: 12,
    padding: 14,
    marginVertical: 12,
    borderWidth: 1,
    borderColor: "#334155",
  },
  metricRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#1E293B",
  },
  metricLabel: {
    color: "#94A3B8",
    fontSize: 12,
  },
  metricValue: {
    fontSize: 13,
    fontWeight: "700",
  },
  successAlert: {
    backgroundColor: "#064E3B20",
    borderWidth: 1,
    borderColor: "#10B981",
    borderRadius: 8,
    padding: 10,
    marginBottom: 10,
  },
  successText: {
    color: "#6EE7B7",
    fontSize: 12,
    fontWeight: "600",
  },
  noteItem: {
    flexDirection: "row",
    marginTop: 6,
    alignItems: "flex-start",
  },
  noteBullet: {
    color: "#C084FC",
    fontSize: 14,
    marginRight: 6,
    lineHeight: 18,
  },
  noteText: {
    color: "#94A3B8",
    fontSize: 12,
    lineHeight: 18,
    flex: 1,
  },
});
