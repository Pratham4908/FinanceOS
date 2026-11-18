import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, Switch, TouchableOpacity } from "react-native";
import {
  calculatePomisJointRules,
  PomisAccountCategory,
  POMIS_JOINT_CAP,
  POMIS_SINGLE_CAP,
} from "@/lib/pomisJointSplitRules";

export function PomisJointSplitCard() {
  const [depositInput, setDepositInput] = useState<string>("1500000");
  const [existingH1Input, setExistingH1Input] = useState<string>("100000");
  const [monthsInput, setMonthsInput] = useState<string>("60");
  const [category, setCategory] = useState<PomisAccountCategory>("JOINT_2_ADULTS");

  const depositAmount = parseFloat(depositInput) || 0;
  const existingHoldingsH1 = parseFloat(existingH1Input) || 0;
  const monthsElapsed = parseInt(monthsInput, 10) || 60;

  const result = calculatePomisJointRules({
    category,
    depositAmount,
    existingSingleHoldingsHolder1: existingHoldingsH1,
    monthsElapsedAtRedemption: monthsElapsed,
  });

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 335 • POMIS JOINT & MINOR</Text>
        </View>
        <Text style={styles.headerSubtitle}>7.4% Monthly Payout</Text>
      </View>

      <Text style={styles.title}>POMIS Joint Account Split & Minor Shield</Text>
      <Text style={styles.description}>
        Post Office Monthly Income Scheme: Up to ₹15 Lakhs for Joint Accounts (equal share split) and ₹9 Lakhs for Single Accounts.
        Minor accounts hold an independent ₹9 Lakh ceiling. 7.4% monthly credited interest.
      </Text>

      <View style={styles.typeSelectorRow}>
        <Text style={styles.label}>Account Structure</Text>
        <View style={styles.typeButtons}>
          <TouchableOpacity
            style={[styles.typeBtn, category === "JOINT_2_ADULTS" && styles.typeBtnActive]}
            onPress={() => setCategory("JOINT_2_ADULTS")}
          >
            <Text style={[styles.typeBtnText, category === "JOINT_2_ADULTS" && styles.typeBtnTextActive]}>
              2 Adults (₹15L)
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.typeBtn, category === "JOINT_3_ADULTS" && styles.typeBtnActive]}
            onPress={() => setCategory("JOINT_3_ADULTS")}
          >
            <Text style={[styles.typeBtnText, category === "JOINT_3_ADULTS" && styles.typeBtnTextActive]}>
              3 Adults (₹15L)
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.typeBtn, category === "MINOR_ACCOUNT" && styles.typeBtnActive]}
            onPress={() => setCategory("MINOR_ACCOUNT")}
          >
            <Text style={[styles.typeBtnText, category === "MINOR_ACCOUNT" && styles.typeBtnTextActive]}>
              Minor (₹9L Ind.)
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Deposit Amount (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={depositInput}
            onChangeText={setDepositInput}
            placeholder="1500000"
            placeholderTextColor="#64748b"
          />
        </View>

        <View style={styles.inputCol}>
          <Text style={styles.label}>Holder 1 Single Holdings (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={existingH1Input}
            onChangeText={setExistingH1Input}
            placeholder="100000"
            placeholderTextColor="#64748b"
          />
        </View>
      </View>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Tenure Elapsed (Months)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={monthsInput}
            onChangeText={setMonthsInput}
            placeholder="60"
            placeholderTextColor="#64748b"
          />
        </View>
      </View>

      <View style={[styles.resultCard, result.isValidDeposit ? styles.pomisBg : styles.ineligibleBg]}>
        <View style={styles.resultHeader}>
          <Text style={styles.resultStatus}>
            {result.isValidDeposit ? "VALID POMIS ACCOUNT CONFIGURATION" : "DEPOSIT LIMIT REJECTED"}
          </Text>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Total Monthly Payout</Text>
            <Text style={[styles.statValue, { color: "#10b981" }]}>
              ₹{result.monthlyPayoutTotal.toLocaleString("en-IN")} / mo
            </Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Payout Per Joint Holder</Text>
            <Text style={[styles.statValue, { color: "#38bdf8" }]}>
              ₹{result.monthlyPayoutPerHolder.toLocaleString("en-IN")} / mo
            </Text>
          </View>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Holder 1 Deemed Share</Text>
            <Text style={[styles.statValue, { color: "#e2e8f0" }]}>
              ₹{result.holder1ShareAmount.toLocaleString("en-IN")}
            </Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Net Principal Returned</Text>
            <Text style={[styles.statValue, { color: result.prematurePenaltyDeduction > 0 ? "#f59e0b" : "#6ee7b7" }]}>
              ₹{result.netPrincipalReturnedAtRedemption.toLocaleString("en-IN")}
            </Text>
          </View>
        </View>

        {result.prematurePenaltyPercent > 0 ? (
          <View style={styles.penaltyBox}>
            <Text style={styles.penaltyText}>
              ⚠️ Premature Penalty: {result.prematurePenaltyPercent}% deduction (₹{result.prematurePenaltyDeduction.toLocaleString("en-IN")}) applied to principal.
            </Text>
          </View>
        ) : null}

        {result.rejectionReason ? (
          <View style={styles.warningBox}>
            <Text style={styles.warningText}>{result.rejectionReason}</Text>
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
  resultCard: {
    borderRadius: 12,
    padding: 16,
    marginTop: 16,
    borderWidth: 1,
  },
  pomisBg: {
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
  penaltyBox: {
    backgroundColor: "rgba(245, 158, 11, 0.15)",
    padding: 10,
    borderRadius: 8,
    marginBottom: 10,
  },
  penaltyText: {
    color: "#fde68a",
    fontSize: 12,
    lineHeight: 16,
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
