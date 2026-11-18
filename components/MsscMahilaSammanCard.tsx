import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, Switch, TouchableOpacity } from "react-native";
import { calculateMsscInvestment } from "@/lib/msscMahilaSammanRules";

export function MsscMahilaSammanCard() {
  const [depositInput, setDepositInput] = useState<string>("200000");
  const [existingDepositsInput, setExistingDepositsInput] = useState<string>("0");
  const [monthsElapsedInput, setMonthsElapsedInput] = useState<string>("4");
  const [monthsHeldInput, setMonthsHeldInput] = useState<string>("24");
  const [isWomanOrGirl, setIsWomanOrGirl] = useState<boolean>(true);
  const [exitType, setExitType] = useState<
    "NORMAL_MATURITY_24M" | "VOLUNTARY_PREMATURE_AFTER_6M" | "COMPASSIONATE_MEDICAL_OR_DEATH"
  >("NORMAL_MATURITY_24M");

  const depositAmount = parseFloat(depositInput) || 0;
  const existingDeposits = parseFloat(existingDepositsInput) || 0;
  const monthsElapsed = parseInt(monthsElapsedInput, 10) || 0;
  const monthsHeld = parseInt(monthsHeldInput, 10) || 24;

  const result = calculateMsscInvestment({
    depositAmount,
    existingMsscTotalDeposits: existingDeposits,
    monthsElapsedSinceLastAccount: monthsElapsed,
    isWomanOrMinorGirl: isWomanOrGirl,
    monthsHeldAtExit: monthsHeld,
    exitType,
  });

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 320 • MSSC 2023</Text>
        </View>
        <Text style={styles.headerSubtitle}>7.5% Sovereign Compounding</Text>
      </View>

      <Text style={styles.title}>Mahila Samman Savings Certificate Engine</Text>
      <Text style={styles.description}>
        2-Year sovereign savings certificate for women & minor girls offering 7.5% p.a. quarterly compounding.
        ₹2,00,000 aggregate cap, 40% partial withdrawal after 1 year, and 0% Section 194A TDS.
      </Text>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Deposit Amount (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={depositInput}
            onChangeText={setDepositInput}
            placeholder="200000"
            placeholderTextColor="#64748b"
          />
        </View>

        <View style={styles.inputCol}>
          <Text style={styles.label}>Existing Holdings (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={existingDepositsInput}
            onChangeText={setExistingDepositsInput}
            placeholder="0"
            placeholderTextColor="#64748b"
          />
        </View>
      </View>

      <View style={styles.exitSelectorRow}>
        <Text style={styles.label}>Exit / Redemption Window</Text>
        <View style={styles.exitButtons}>
          <TouchableOpacity
            style={[styles.exitBtn, exitType === "NORMAL_MATURITY_24M" && styles.exitBtnActive]}
            onPress={() => setExitType("NORMAL_MATURITY_24M")}
          >
            <Text style={[styles.exitBtnText, exitType === "NORMAL_MATURITY_24M" && styles.exitBtnTextActive]}>
              24M Maturity (7.5%)
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.exitBtn, exitType === "VOLUNTARY_PREMATURE_AFTER_6M" && styles.exitBtnActive]}
            onPress={() => setExitType("VOLUNTARY_PREMATURE_AFTER_6M")}
          >
            <Text
              style={[
                styles.exitBtnText,
                exitType === "VOLUNTARY_PREMATURE_AFTER_6M" && styles.exitBtnTextActive,
              ]}
            >
              Premature {">"} 6M (5.5%)
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.switchRow}>
        <View style={styles.switchCol}>
          <Text style={styles.switchLabel}>Female Citizen or Minor Girl Guardian?</Text>
          <Text style={styles.switchSublabel}>Statutory gender eligibility</Text>
        </View>
        <Switch
          value={isWomanOrGirl}
          onValueChange={setIsWomanOrGirl}
          trackColor={{ false: "#334155", true: "#ec4899" }}
          thumbColor="#ffffff"
        />
      </View>

      <View style={[styles.resultCard, result.isValidAccount ? styles.msscActiveBg : styles.msscInvalidBg]}>
        <View style={styles.resultHeader}>
          <Text style={styles.resultStatus}>
            {result.isValidAccount ? `APPROVED @ ${result.effectiveAnnualRate}% P.A.` : "ACCOUNT REJECTED"}
          </Text>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Maturity Payout</Text>
            <Text style={[styles.statValue, { color: "#ec4899" }]}>
              ₹{result.maturityAmount.toLocaleString("en-IN")}
            </Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Interest Earned</Text>
            <Text style={[styles.statValue, { color: "#10b981" }]}>
              ₹{result.interestEarned.toLocaleString("en-IN")}
            </Text>
          </View>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Max 40% Partial Withdrawal (Yr 2)</Text>
            <Text style={[styles.statValue, { color: "#38bdf8" }]}>
              ₹{result.maxAllowablePartialWithdrawal.toLocaleString("en-IN")}
            </Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>TDS Deducted (Sec 194A)</Text>
            <Text style={[styles.statValue, { color: "#e2e8f0" }]}>₹0 (Exempt)</Text>
          </View>
        </View>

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
    backgroundColor: "rgba(236, 72, 153, 0.15)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "rgba(236, 72, 153, 0.3)",
  },
  tagText: {
    color: "#ec4899",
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
  exitSelectorRow: {
    marginBottom: 14,
  },
  exitButtons: {
    flexDirection: "row",
    gap: 8,
    marginTop: 4,
  },
  exitBtn: {
    flex: 1,
    backgroundColor: "#0f172a",
    borderWidth: 1,
    borderColor: "#334155",
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: "center",
  },
  exitBtnActive: {
    borderColor: "#ec4899",
    backgroundColor: "rgba(236, 72, 153, 0.12)",
  },
  exitBtnText: {
    fontSize: 11,
    color: "#94a3b8",
    fontWeight: "600",
  },
  exitBtnTextActive: {
    color: "#ec4899",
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
  msscActiveBg: {
    backgroundColor: "rgba(236, 72, 153, 0.08)",
    borderColor: "rgba(236, 72, 153, 0.3)",
  },
  msscInvalidBg: {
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
