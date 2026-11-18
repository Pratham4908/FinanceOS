import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from "react-native";
import {
  calculateMsscExitStatus,
  MsscActionType,
  MsscClosureReason,
} from "@/lib/msscPartialWithdrawalRules";

export function MsscPartialWithdrawalCard() {
  const [depositInput, setDepositInput] = useState<string>("200000"); // 2 Lakhs max
  const [monthsInput, setMonthsInput] = useState<string>("14");
  const [requestedInput, setRequestedInput] = useState<string>("80000");
  const [actionType, setActionType] = useState<MsscActionType>("PARTIAL_WITHDRAWAL_40_PERCENT");
  const [closureReason, setClosureReason] = useState<MsscClosureReason>("VOLUNTARY_PREMATURE_EXIT");

  const initialPrincipalDeposit = parseFloat(depositInput) || 0;
  const monthsElapsedSinceOpening = parseInt(monthsInput, 10) || 14;
  const requestedWithdrawalAmount = parseFloat(requestedInput) || 0;

  const result = calculateMsscExitStatus({
    initialPrincipalDeposit,
    actionType,
    monthsElapsedSinceOpening,
    requestedWithdrawalAmount,
    closureReason,
  });

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 350 • MSSC EXIT</Text>
        </View>
        <Text style={styles.headerSubtitle}>40% Withdrawal &amp; Closure</Text>
      </View>

      <Text style={styles.title}>Mahila Samman (MSSC) 40% Liquidity &amp; Emergency Exit</Text>
      <Text style={styles.description}>
        Paragraph 7 unlocks 40% partial liquidity after 1 year. Premature closure permitted after 6 months (with 2% penal rate cut
        to 5.5%), or anytime with full 7.5% compounding on demise or critical medical emergencies.
      </Text>

      {/* Action Type Selector */}
      <View style={styles.tabRow}>
        <TouchableOpacity
          style={[styles.tabBtn, actionType === "PARTIAL_WITHDRAWAL_40_PERCENT" && styles.tabBtnActive]}
          onPress={() => setActionType("PARTIAL_WITHDRAWAL_40_PERCENT")}
        >
          <Text style={[styles.tabText, actionType === "PARTIAL_WITHDRAWAL_40_PERCENT" && styles.tabTextActive]}>
            40% Partial Withdrawal (&gt; 1 Yr)
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabBtn, actionType === "PREMATURE_ACCOUNT_CLOSURE" && styles.tabBtnActive]}
          onPress={() => setActionType("PREMATURE_ACCOUNT_CLOSURE")}
        >
          <Text style={[styles.tabText, actionType === "PREMATURE_ACCOUNT_CLOSURE" && styles.tabTextActive]}>
            Premature Account Closure
          </Text>
        </TouchableOpacity>
      </View>

      {actionType === "PREMATURE_ACCOUNT_CLOSURE" && (
        <View style={styles.reasonRow}>
          <TouchableOpacity
            style={[styles.reasonBtn, closureReason === "VOLUNTARY_PREMATURE_EXIT" && styles.reasonBtnActive]}
            onPress={() => setClosureReason("VOLUNTARY_PREMATURE_EXIT")}
          >
            <Text
              style={[styles.reasonText, closureReason === "VOLUNTARY_PREMATURE_EXIT" && styles.reasonTextActive]}
            >
              Voluntary (&gt;6 Mo: 5.5%)
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.reasonBtn, closureReason === "LIFE_THREATENING_MEDICAL_EMERGENCY" && styles.reasonBtnActive]}
            onPress={() => setClosureReason("LIFE_THREATENING_MEDICAL_EMERGENCY")}
          >
            <Text
              style={[styles.reasonText, closureReason === "LIFE_THREATENING_MEDICAL_EMERGENCY" && styles.reasonTextActive]}
            >
              Medical / Demise (7.5% Full)
            </Text>
          </TouchableOpacity>
        </View>
      )}

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>MSSC Principal (₹ Max 2L)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={depositInput}
            onChangeText={setDepositInput}
            placeholder="200000"
            placeholderTextColor="#71717A"
          />
        </View>

        <View style={styles.inputCol}>
          <Text style={styles.label}>Months Elapsed (0 - 24)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={monthsInput}
            onChangeText={setMonthsInput}
            placeholder="14"
            placeholderTextColor="#71717A"
          />
        </View>
      </View>

      {actionType === "PARTIAL_WITHDRAWAL_40_PERCENT" && (
        <View style={styles.singleInputRow}>
          <Text style={styles.label}>Requested Withdrawal Amount (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={requestedInput}
            onChangeText={setRequestedInput}
            placeholder="80000"
            placeholderTextColor="#71717A"
          />
        </View>
      )}

      <View style={styles.kpiContainer}>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>Exit Permission</Text>
          <Text style={result.isPermitted ? styles.kpiValueGreen : styles.kpiValueRed}>
            {result.isPermitted ? "APPROVED" : "BARRED"}
          </Text>
          <Text style={styles.kpiSub}>{result.actionSummary}</Text>
        </View>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>Compounding Rate</Text>
          <Text style={result.is2PercentPenalDeductionApplied ? styles.kpiValueRed : styles.kpiValueGreen}>
            {result.applicableCompoundingRatePercent}% p.a.
          </Text>
          <Text style={styles.kpiSub}>
            {result.is2PercentPenalDeductionApplied ? "200 bps Penalty Applied" : "Full Sovereign Rate"}
          </Text>
        </View>
      </View>

      <View style={styles.kpiContainer}>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>Approved Payout</Text>
          <Text style={styles.kpiValueGreen}>
            ₹
            {(actionType === "PARTIAL_WITHDRAWAL_40_PERCENT"
              ? result.approvedWithdrawalAmount
              : result.finalClosurePayoutAmount
            ).toLocaleString("en-IN")}
          </Text>
          <Text style={styles.kpiSub}>
            {actionType === "PARTIAL_WITHDRAWAL_40_PERCENT" ? "Withdrawal Credited" : "Full Account Settlement"}
          </Text>
        </View>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>Remaining Corpus</Text>
          <Text style={styles.kpiValue}>₹{result.remainingCorpusInMssc.toLocaleString("en-IN")}</Text>
          <Text style={styles.kpiSub}>Continues at 7.5%</Text>
        </View>
      </View>

      {result.disqualificationReason ? (
        <View style={styles.alertBox}>
          <Text style={styles.alertText}>{result.disqualificationReason}</Text>
        </View>
      ) : null}

      <View style={styles.notesSection}>
        {result.notes.map((note: string, index: number) => (
          <Text key={index} style={styles.noteLine}>
            • {note}
          </Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#18181B",
    borderRadius: 16,
    padding: 20,
    marginVertical: 12,
    borderWidth: 1,
    borderColor: "#27272A",
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  tag: {
    backgroundColor: "rgba(236, 72, 153, 0.15)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(236, 72, 153, 0.3)",
  },
  tagText: {
    color: "#F472B6",
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  headerSubtitle: {
    color: "#A1A1AA",
    fontSize: 12,
    fontWeight: "500",
  },
  title: {
    color: "#FAFAFA",
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 6,
  },
  description: {
    color: "#A1A1AA",
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 16,
  },
  tabRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 12,
  },
  tabBtn: {
    flex: 1,
    backgroundColor: "#27272A",
    borderRadius: 8,
    paddingVertical: 8,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#3F3F46",
  },
  tabBtnActive: {
    backgroundColor: "rgba(236, 72, 153, 0.15)",
    borderColor: "#EC4899",
  },
  tabText: {
    color: "#A1A1AA",
    fontSize: 11,
    fontWeight: "600",
    textAlign: "center",
  },
  tabTextActive: {
    color: "#F472B6",
    fontWeight: "700",
  },
  reasonRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 12,
  },
  reasonBtn: {
    flex: 1,
    backgroundColor: "#27272A",
    borderRadius: 8,
    paddingVertical: 6,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#3F3F46",
  },
  reasonBtnActive: {
    backgroundColor: "rgba(16, 185, 129, 0.15)",
    borderColor: "#10B981",
  },
  reasonText: {
    color: "#A1A1AA",
    fontSize: 11,
    fontWeight: "600",
  },
  reasonTextActive: {
    color: "#10B981",
    fontWeight: "700",
  },
  inputsGrid: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 12,
  },
  inputCol: {
    flex: 1,
  },
  singleInputRow: {
    marginBottom: 12,
  },
  label: {
    color: "#D4D4D8",
    fontSize: 12,
    fontWeight: "600",
    marginBottom: 6,
  },
  input: {
    backgroundColor: "#27272A",
    borderRadius: 8,
    color: "#FAFAFA",
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 14,
    borderWidth: 1,
    borderColor: "#3F3F46",
  },
  kpiContainer: {
    flexDirection: "row",
    gap: 12,
    marginVertical: 6,
  },
  kpiBox: {
    flex: 1,
    backgroundColor: "#27272A",
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: "#3F3F46",
  },
  kpiLabel: {
    color: "#A1A1AA",
    fontSize: 11,
    fontWeight: "600",
    textTransform: "uppercase",
    marginBottom: 4,
  },
  kpiValue: {
    color: "#FAFAFA",
    fontSize: 17,
    fontWeight: "700",
    marginBottom: 2,
  },
  kpiValueGreen: {
    color: "#34D399",
    fontSize: 17,
    fontWeight: "700",
    marginBottom: 2,
  },
  kpiValueRed: {
    color: "#F87171",
    fontSize: 17,
    fontWeight: "700",
    marginBottom: 2,
  },
  kpiSub: {
    color: "#71717A",
    fontSize: 11,
  },
  alertBox: {
    backgroundColor: "rgba(239, 68, 68, 0.15)",
    borderWidth: 1,
    borderColor: "rgba(239, 68, 68, 0.3)",
    padding: 10,
    borderRadius: 8,
    marginVertical: 8,
  },
  alertText: {
    color: "#F87171",
    fontSize: 12,
    lineHeight: 16,
  },
  notesSection: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: "#27272A",
  },
  noteLine: {
    color: "#9CA3AF",
    fontSize: 11,
    lineHeight: 16,
    marginVertical: 2,
  },
});
