import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, Switch, TouchableOpacity } from "react-native";
import {
  calculateSection194nCashTds,
  PayeeCategory,
} from "@/lib/section194nCashWithdrawalRules";

export function Section194nCashWithdrawalCard() {
  const [currentWithdrawalInput, setCurrentWithdrawalInput] = useState<string>("2500000");
  const [priorWithdrawalInput, setPriorWithdrawalInput] = useState<string>("8500000");
  const [isFiler, setIsFiler] = useState<boolean>(true);
  const [hasValidPan, setHasValidPan] = useState<boolean>(true);
  const [category, setCategory] = useState<PayeeCategory>("INDIVIDUAL_OR_BUSINESS");

  const currentWithdrawal = parseFloat(currentWithdrawalInput) || 0;
  const priorWithdrawals = parseFloat(priorWithdrawalInput) || 0;

  const result = calculateSection194nCashTds({
    payeeCategory: category,
    isRegularItrFiler: isFiler,
    currentWithdrawalAmount: currentWithdrawal,
    priorWithdrawalsInFy: priorWithdrawals,
    hasValidPan,
  });

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 323 • SEC 194N</Text>
        </View>
        <Text style={styles.headerSubtitle}>₹20L / ₹1Cr / ₹3Cr Hierarchy</Text>
      </View>

      <Text style={styles.title}>High-Value Cash Withdrawal TDS Sentinel</Text>
      <Text style={styles.description}>
        2% TDS on cash withdrawals exceeding ₹1 Crore for compliant filers. Strict non-filers face 2% TDS from ₹20 Lakhs
        and 5% above ₹1 Crore. Co-operative societies enjoy an enhanced ₹3 Crore threshold.
      </Text>

      <View style={styles.categorySelectorRow}>
        <Text style={styles.label}>Account Holder Entity</Text>
        <View style={styles.categoryButtons}>
          <TouchableOpacity
            style={[styles.catBtn, category === "INDIVIDUAL_OR_BUSINESS" && styles.catBtnActive]}
            onPress={() => setCategory("INDIVIDUAL_OR_BUSINESS")}
          >
            <Text style={[styles.catBtnText, category === "INDIVIDUAL_OR_BUSINESS" && styles.catBtnTextActive]}>
              Individual / Firm
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.catBtn, category === "COOPERATIVE_SOCIETY" && styles.catBtnActive]}
            onPress={() => setCategory("COOPERATIVE_SOCIETY")}
          >
            <Text style={[styles.catBtnText, category === "COOPERATIVE_SOCIETY" && styles.catBtnTextActive]}>
              Co-op Society (₹3Cr)
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.catBtn, category === "APMC_COMMISSION_AGENT" && styles.catBtnActive]}
            onPress={() => setCategory("APMC_COMMISSION_AGENT")}
          >
            <Text style={[styles.catBtnText, category === "APMC_COMMISSION_AGENT" && styles.catBtnTextActive]}>
              APMC Agent
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Current Withdrawal (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={currentWithdrawalInput}
            onChangeText={setCurrentWithdrawalInput}
            placeholder="2500000"
            placeholderTextColor="#64748b"
          />
        </View>

        <View style={styles.inputCol}>
          <Text style={styles.label}>Prior FY Withdrawals (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={priorWithdrawalInput}
            onChangeText={setPriorWithdrawalInput}
            placeholder="8500000"
            placeholderTextColor="#64748b"
          />
        </View>
      </View>

      <View style={styles.switchRow}>
        <View style={styles.switchCol}>
          <Text style={styles.switchLabel}>Filed ITR in Last 3 Assessment Years?</Text>
          <Text style={styles.switchSublabel}>Non-filers trigger penal ₹20L threshold & 5% rate</Text>
        </View>
        <Switch
          value={isFiler}
          onValueChange={setIsFiler}
          trackColor={{ false: "#ef4444", true: "#10b981" }}
          thumbColor="#ffffff"
        />
      </View>

      <View style={styles.switchRow}>
        <View style={styles.switchCol}>
          <Text style={styles.switchLabel}>Valid PAN Linked with Bank?</Text>
          <Text style={styles.switchSublabel}>Section 206AA penal 20% guard</Text>
        </View>
        <Switch
          value={hasValidPan}
          onValueChange={setHasValidPan}
          trackColor={{ false: "#334155", true: "#10b981" }}
          thumbColor="#ffffff"
        />
      </View>

      <View style={[styles.resultCard, result.isTdsApplicable ? styles.tdsActiveBg : styles.tdsExemptBg]}>
        <View style={styles.resultHeader}>
          <Text style={styles.resultStatus}>
            {result.isTdsApplicable ? `TDS APPLICABLE: ${result.effectiveRateDescription}` : "EXEMPT FROM 194N TDS"}
          </Text>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>TDS on Current Tx</Text>
            <Text style={[styles.statValue, { color: result.tdsDeductedOnCurrentTx > 0 ? "#f87171" : "#10b981" }]}>
              ₹{result.tdsDeductedOnCurrentTx.toLocaleString("en-IN")}
            </Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Total TDS in FY</Text>
            <Text style={[styles.statValue, { color: "#38bdf8" }]}>
              ₹{result.totalTdsDeductedInFy.toLocaleString("en-IN")}
            </Text>
          </View>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Applicable Threshold</Text>
            <Text style={[styles.statValue, { color: "#e2e8f0" }]}>
              ₹{result.thresholdApplicable.toLocaleString("en-IN")}
            </Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Cumulative FY Withdrawals</Text>
            <Text style={[styles.statValue, { color: "#cbd5e1" }]}>
              ₹{result.aggregateWithdrawalsInFy.toLocaleString("en-IN")}
            </Text>
          </View>
        </View>

        {result.exemptionGround ? (
          <View style={styles.exemptGroundBox}>
            <Text style={styles.exemptGroundText}>{result.exemptionGround}</Text>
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
    backgroundColor: "rgba(239, 68, 68, 0.15)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "rgba(239, 68, 68, 0.3)",
  },
  tagText: {
    color: "#f87171",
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
  categorySelectorRow: {
    marginBottom: 12,
  },
  categoryButtons: {
    flexDirection: "row",
    gap: 8,
    marginTop: 4,
  },
  catBtn: {
    flex: 1,
    backgroundColor: "#0f172a",
    borderWidth: 1,
    borderColor: "#334155",
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: "center",
  },
  catBtnActive: {
    borderColor: "#f87171",
    backgroundColor: "rgba(239, 68, 68, 0.12)",
  },
  catBtnText: {
    fontSize: 11,
    color: "#94a3b8",
    fontWeight: "600",
  },
  catBtnTextActive: {
    color: "#f87171",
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
  tdsActiveBg: {
    backgroundColor: "rgba(239, 68, 68, 0.08)",
    borderColor: "rgba(239, 68, 68, 0.3)",
  },
  tdsExemptBg: {
    backgroundColor: "rgba(16, 185, 129, 0.08)",
    borderColor: "rgba(16, 185, 129, 0.3)",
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
  exemptGroundBox: {
    backgroundColor: "rgba(16, 185, 129, 0.12)",
    padding: 10,
    borderRadius: 8,
    marginBottom: 10,
  },
  exemptGroundText: {
    color: "#6ee7b7",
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
