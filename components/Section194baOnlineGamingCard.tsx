import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, Switch } from "react-native";
import { calculateRule133NetWinningsTds } from "@/lib/section194baOnlineGamingRules";

export function Section194baOnlineGamingCard() {
  const [currentWithdrawalInput, setCurrentWithdrawalInput] = useState<string>("20000");
  const [priorWithdrawalsInput, setPriorWithdrawalsInput] = useState<string>("15000");
  const [depositsInput, setDepositsInput] = useState<string>("18000");
  const [openingBalanceInput, setOpeningBalanceInput] = useState<string>("0");
  const [closingBalanceInput, setClosingBalanceInput] = useState<string>("5000");
  const [priorTdsInput, setPriorTdsInput] = useState<string>("0");
  const [hasValidPan, setHasValidPan] = useState<boolean>(true);

  const currentWithdrawal = parseFloat(currentWithdrawalInput) || 0;
  const priorWithdrawals = parseFloat(priorWithdrawalsInput) || 0;
  const deposits = parseFloat(depositsInput) || 0;
  const openingBalance = parseFloat(openingBalanceInput) || 0;
  const closingBalance = parseFloat(closingBalanceInput) || 0;
  const priorTds = parseFloat(priorTdsInput) || 0;

  const result = calculateRule133NetWinningsTds({
    totalWithdrawalsInFy: priorWithdrawals,
    currentWithdrawalRequested: currentWithdrawal,
    totalDepositsInFy: deposits,
    openingBalanceAtStartOfFy: openingBalance,
    remainingAccountBalanceAfterWithdrawal: closingBalance,
    priorTdsAlreadyDeductedInFy: priorTds,
    hasValidPan,
  });

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 325 • SEC 194BA & RULE 133</Text>
        </View>
        <Text style={styles.headerSubtitle}>30% Flat TDS (No Limit)</Text>
      </View>

      <Text style={styles.title}>Online Gaming Net Winnings TDS Engine</Text>
      <Text style={styles.description}>
        Flat 30% TDS on net winnings under Section 194BA computed via statutory Rule 133 formula:
        (Withdrawals + Closing Balance) - (Deposits + Opening Balance). Zero minimum threshold.
      </Text>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Withdrawal Request (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={currentWithdrawalInput}
            onChangeText={setCurrentWithdrawalInput}
            placeholder="20000"
            placeholderTextColor="#64748b"
          />
        </View>

        <View style={styles.inputCol}>
          <Text style={styles.label}>Total Deposits in FY (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={depositsInput}
            onChangeText={setDepositsInput}
            placeholder="18000"
            placeholderTextColor="#64748b"
          />
        </View>
      </View>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Prior FY Withdrawals (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={priorWithdrawalsInput}
            onChangeText={setPriorWithdrawalsInput}
            placeholder="15000"
            placeholderTextColor="#64748b"
          />
        </View>

        <View style={styles.inputCol}>
          <Text style={styles.label}>Remaining Wallet Balance (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={closingBalanceInput}
            onChangeText={setClosingBalanceInput}
            placeholder="5000"
            placeholderTextColor="#64748b"
          />
        </View>
      </View>

      <View style={styles.switchRow}>
        <View style={styles.switchCol}>
          <Text style={styles.switchLabel}>Valid PAN Linked to Gaming Profile?</Text>
          <Text style={styles.switchSublabel}>Form 26AS / AIS tax credit validation</Text>
        </View>
        <Switch
          value={hasValidPan}
          onValueChange={setHasValidPan}
          trackColor={{ false: "#ef4444", true: "#10b981" }}
          thumbColor="#ffffff"
        />
      </View>

      <View style={[styles.resultCard, result.isSubjectToTds ? styles.gamingTdsBg : styles.gamingZeroBg]}>
        <View style={styles.resultHeader}>
          <Text style={styles.resultStatus}>
            {result.isSubjectToTds ? "30% TDS DEDUCTED UNDER SEC 194BA" : "ZERO TDS (NET GAIN <= 0)"}
          </Text>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Net Taxable Winnings (Rule 133)</Text>
            <Text style={[styles.statValue, { color: "#f59e0b" }]}>
              ₹{result.grossNetWinnings.toLocaleString("en-IN")}
            </Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>TDS on Current Withdrawal</Text>
            <Text style={[styles.statValue, { color: result.tdsDeductibleOnCurrentWithdrawal > 0 ? "#f87171" : "#10b981" }]}>
              ₹{result.tdsDeductibleOnCurrentWithdrawal.toLocaleString("en-IN")}
            </Text>
          </View>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Net Bank Payout</Text>
            <Text style={[styles.statValue, { color: "#38bdf8" }]}>
              ₹{result.netPayoutToPlayer.toLocaleString("en-IN")}
            </Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Cumulative TDS for FY</Text>
            <Text style={[styles.statValue, { color: "#e2e8f0" }]}>
              ₹{result.totalTdsPayableForFy.toLocaleString("en-IN")}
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
  gamingTdsBg: {
    backgroundColor: "rgba(239, 68, 68, 0.08)",
    borderColor: "rgba(239, 68, 68, 0.3)",
  },
  gamingZeroBg: {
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
