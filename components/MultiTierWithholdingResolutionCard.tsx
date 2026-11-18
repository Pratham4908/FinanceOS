import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, Switch, TouchableOpacity } from "react-native";
import {
  resolveMultiTierWithholding,
  TransactionContext,
} from "@/lib/multiTierWithholdingResolutionRules";

export function MultiTierWithholdingResolutionCard() {
  const [grossInput, setGrossInput] = useState<string>("500000");
  const [context, setContext] = useState<TransactionContext>("EVENT_MANAGEMENT_COMPOSITE_CONTRACT");
  const [isCompany, setIsCompany] = useState<boolean>(true);
  const [hasPan, setHasPan] = useState<boolean>(true);

  const grossAmount = parseFloat(grossInput) || 0;

  const result = resolveMultiTierWithholding({
    context,
    grossAmount,
    payeeType: isCompany ? "COMPANY_OR_FIRM" : "INDIVIDUAL_OR_HUF",
    hasValidPan: hasPan,
  });

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 337 • SEC 194R vs 194J vs 194C</Text>
        </View>
        <Text style={styles.headerSubtitle}>Withholding Resolver</Text>
      </View>

      <Text style={styles.title}>Multi-Tier Intermediary Withholding Resolver</Text>
      <Text style={styles.description}>
        Resolves statutory conflicts between Section 194C (contractors/event managers), Section 194J (professional fees),
        and Section 194R (business perks) per CBDT Circular 12/2022 guidelines.
      </Text>

      <View style={styles.contextSelectorRow}>
        <Text style={styles.label}>Transaction Profile</Text>
        <View style={styles.contextButtons}>
          <TouchableOpacity
            style={[styles.ctxBtn, context === "EVENT_MANAGEMENT_COMPOSITE_CONTRACT" && styles.ctxBtnActive]}
            onPress={() => setContext("EVENT_MANAGEMENT_COMPOSITE_CONTRACT")}
          >
            <Text style={[styles.ctxBtnText, context === "EVENT_MANAGEMENT_COMPOSITE_CONTRACT" && styles.ctxBtnTextActive]}>
              Event Contract (194C)
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.ctxBtn, context === "DEALER_INCENTIVE_LEISURE_TRIP" && styles.ctxBtnActive]}
            onPress={() => setContext("DEALER_INCENTIVE_LEISURE_TRIP")}
          >
            <Text style={[styles.ctxBtnText, context === "DEALER_INCENTIVE_LEISURE_TRIP" && styles.ctxBtnTextActive]}>
              Dealer Trip (194R)
            </Text>
          </TouchableOpacity>
        </View>
        <View style={[styles.contextButtons, { marginTop: 6 }]}>
          <TouchableOpacity
            style={[styles.ctxBtn, context === "CONSULTANT_TRAVEL_REIMBURSEMENT_CONSULTANT_NAME" && styles.ctxBtnActive]}
            onPress={() => setContext("CONSULTANT_TRAVEL_REIMBURSEMENT_CONSULTANT_NAME")}
          >
            <Text style={[styles.ctxBtnText, context === "CONSULTANT_TRAVEL_REIMBURSEMENT_CONSULTANT_NAME" && styles.ctxBtnTextActive]}>
              Travel Bill (194J)
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.ctxBtn, context === "CONSULTANT_PURE_AGENT_CLIENT_NAME" && styles.ctxBtnActive]}
            onPress={() => setContext("CONSULTANT_PURE_AGENT_CLIENT_NAME")}
          >
            <Text style={[styles.ctxBtnText, context === "CONSULTANT_PURE_AGENT_CLIENT_NAME" && styles.ctxBtnTextActive]}>
              Pure Agent (Exempt)
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Transaction Value (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={grossInput}
            onChangeText={setGrossInput}
            placeholder="500000"
            placeholderTextColor="#64748b"
          />
        </View>
      </View>

      <View style={styles.switchRow}>
        <View style={styles.switchCol}>
          <Text style={styles.switchLabel}>Payee is Corporate / Firm Entity?</Text>
          <Text style={styles.switchSublabel}>Affects Section 194C rate (2% vs 1%)</Text>
        </View>
        <Switch
          value={isCompany}
          onValueChange={setIsCompany}
          trackColor={{ false: "#334155", true: "#38bdf8" }}
          thumbColor="#ffffff"
        />
      </View>

      <View style={styles.switchRow}>
        <View style={styles.switchCol}>
          <Text style={styles.switchLabel}>Valid PAN Furnished by Payee?</Text>
          <Text style={styles.switchSublabel}>20% penal rate if PAN missing</Text>
        </View>
        <Switch
          value={hasPan}
          onValueChange={setHasPan}
          trackColor={{ false: "#334155", true: "#10b981" }}
          thumbColor="#ffffff"
        />
      </View>

      <View style={[styles.resultCard, styles.resolverBg]}>
        <View style={styles.resultHeader}>
          <Text style={styles.resultStatus}>
            GOVERNING SECTION: {result.governingSection} @ {result.statutoryTdsRatePercent}%
          </Text>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>TDS Deductible</Text>
            <Text style={[styles.statValue, { color: result.tdsAmount > 0 ? "#f87171" : "#10b981" }]}>
              ₹{result.tdsAmount.toLocaleString("en-IN")}
            </Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Net Disbursed to Payee</Text>
            <Text style={[styles.statValue, { color: "#38bdf8" }]}>
              ₹{result.netPayout.toLocaleString("en-IN")}
            </Text>
          </View>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Nature of Payment</Text>
            <Text style={[styles.statValue, { fontSize: 13, color: "#e2e8f0" }]}>
              {result.natureOfPayment}
            </Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Form 26Q Code</Text>
            <Text style={[styles.statValue, { color: "#f59e0b" }]}>
              {result.reportingCodeForm26Q}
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
  contextSelectorRow: {
    marginBottom: 12,
  },
  contextButtons: {
    flexDirection: "row",
    gap: 8,
  },
  ctxBtn: {
    flex: 1,
    backgroundColor: "#0f172a",
    borderWidth: 1,
    borderColor: "#334155",
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: "center",
  },
  ctxBtnActive: {
    borderColor: "#f59e0b",
    backgroundColor: "rgba(245, 158, 11, 0.12)",
  },
  ctxBtnText: {
    fontSize: 11,
    color: "#94a3b8",
    fontWeight: "600",
  },
  ctxBtnTextActive: {
    color: "#f59e0b",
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
  resolverBg: {
    backgroundColor: "rgba(245, 158, 11, 0.08)",
    borderColor: "rgba(245, 158, 11, 0.3)",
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
