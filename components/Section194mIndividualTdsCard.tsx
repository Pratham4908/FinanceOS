import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, Switch, TouchableOpacity } from "react-native";
import {
  evaluateSection194mTds,
  SEC_194M_STATUTORY_THRESHOLD,
  SEC_194M_STANDARD_RATE,
} from "@/lib/section194mIndividualTdsRules";

export function Section194mIndividualTdsCard() {
  const [currentAmountInput, setCurrentAmountInput] = useState<string>("1000000");
  const [priorPaymentsInput, setPriorPaymentsInput] = useState<string>("4500000");
  const [isIndividualOrHuf, setIsIndividualOrHuf] = useState<boolean>(true);
  const [liableUnder194C_or_194J, setLiableUnder194C_or_194J] = useState<boolean>(false);
  const [hasValidPan, setHasValidPan] = useState<boolean>(true);

  const currentAmt = parseFloat(currentAmountInput) || 0;
  const priorAmt = parseFloat(priorPaymentsInput) || 0;

  const result = evaluateSection194mTds({
    payerIsIndividualOrHuf: isIndividualOrHuf,
    isLiableUnder194C_or_194J: liableUnder194C_or_194J,
    currentPaymentAmount: currentAmt,
    priorPaymentsInFyToSamePayee: priorAmt,
    hasValidPan,
  });

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 297 • SEC 194M</Text>
        </View>
        <Text style={styles.headerSubtitle}>₹50L Personal TDS Threshold</Text>
      </View>

      <Text style={styles.title}>Individual & HUF Contractor TDS Sentinel</Text>
      <Text style={styles.description}>
        5% TDS on payments to contractors or professionals by individuals/HUFs exceeding ₹50 Lakhs in FY
        (weddings, home construction, interior design). PAN-based Form 26QD without TAN.
      </Text>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Current Payment (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={currentAmountInput}
            onChangeText={setCurrentAmountInput}
            placeholder="1000000"
            placeholderTextColor="#64748b"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Prior FY Payments (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={priorPaymentsInput}
            onChangeText={setPriorPaymentsInput}
            placeholder="4500000"
            placeholderTextColor="#64748b"
          />
        </View>
      </View>

      <View style={styles.toggleRow}>
        <Text style={styles.toggleLabel}>Payer is Individual or HUF:</Text>
        <Switch
          value={isIndividualOrHuf}
          onValueChange={setIsIndividualOrHuf}
          thumbColor={isIndividualOrHuf ? "#38bdf8" : "#94a3b8"}
        />
      </View>

      <View style={styles.toggleRow}>
        <Text style={styles.toggleLabel}>Liable to 44AB Audit (regular 194C/J):</Text>
        <Switch
          value={liableUnder194C_or_194J}
          onValueChange={setLiableUnder194C_or_194J}
          thumbColor={liableUnder194C_or_194J ? "#ef4444" : "#94a3b8"}
        />
      </View>

      <View style={styles.toggleRow}>
        <Text style={styles.toggleLabel}>Payee Valid PAN Furnished:</Text>
        <Switch
          value={hasValidPan}
          onValueChange={setHasValidPan}
          thumbColor={hasValidPan ? "#34d399" : "#ef4444"}
        />
      </View>

      <View style={styles.resultBox}>
        <View style={styles.resHeaderRow}>
          <Text style={styles.resHeaderTitle}>Withholding Verdict:</Text>
          <Text
            style={[
              styles.rateBadge,
              result.isApplicableUnderSection194M ? styles.badgeDeduct : styles.badgeExempt,
            ]}
          >
            {result.isApplicableUnderSection194M
              ? `DEDUCT 194M @ ${result.tdsRatePercent}%`
              : "NIL TDS (EXEMPT)"}
          </Text>
        </View>

        <View style={styles.statRow}>
          <Text style={styles.statLabel}>TDS to Deduct Now:</Text>
          <Text style={result.isApplicableUnderSection194M ? styles.valRed : styles.valGreen}>
            ₹{result.tdsAmountToDeduct.toLocaleString("en-IN")}
          </Text>
        </View>

        <View style={styles.statRow}>
          <Text style={styles.statLabel}>Net Disbursal to Contractor:</Text>
          <Text style={styles.valWhite}>₹{result.netPayableToPayee.toLocaleString("en-IN")}</Text>
        </View>

        <View style={[styles.statRow, styles.divider]}>
          <Text style={styles.statLabel}>Cumulative FY Payout:</Text>
          <Text style={styles.valGray}>
            ₹{result.cumulativeFyAmount.toLocaleString("en-IN")} / ₹
            {SEC_194M_STATUTORY_THRESHOLD.toLocaleString("en-IN")}
          </Text>
        </View>
      </View>

      <View style={styles.instructionsBox}>
        {result.complianceInstructions.map((inst, idx) => (
          <Text key={idx} style={styles.instructionText}>
            • {inst}
          </Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#0f172a",
    borderRadius: 14,
    padding: 16,
    marginVertical: 8,
    borderWidth: 1,
    borderColor: "#1e293b",
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  tag: {
    backgroundColor: "#701a75",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  tagText: {
    color: "#f472b6",
    fontSize: 10,
    fontWeight: "700",
  },
  headerSubtitle: {
    color: "#94a3b8",
    fontSize: 12,
    fontWeight: "600",
  },
  title: {
    fontSize: 16,
    fontWeight: "700",
    color: "#f8fafc",
    marginBottom: 4,
  },
  description: {
    fontSize: 12,
    color: "#94a3b8",
    lineHeight: 17,
    marginBottom: 10,
  },
  inputsGrid: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 8,
  },
  inputCol: {
    flex: 1,
  },
  label: {
    fontSize: 11,
    color: "#94a3b8",
    marginBottom: 4,
    fontWeight: "600",
  },
  input: {
    backgroundColor: "#1e293b",
    color: "#f8fafc",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
    fontSize: 13,
    borderWidth: 1,
    borderColor: "#334155",
  },
  toggleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginVertical: 3,
  },
  toggleLabel: {
    fontSize: 12,
    color: "#cbd5e1",
    flex: 1,
    paddingRight: 6,
  },
  resultBox: {
    backgroundColor: "#1e293b",
    borderRadius: 10,
    padding: 12,
    marginTop: 8,
    marginBottom: 8,
  },
  resHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
    paddingBottom: 4,
    borderBottomWidth: 1,
    borderBottomColor: "#334155",
  },
  resHeaderTitle: {
    fontSize: 12,
    color: "#94a3b8",
  },
  rateBadge: {
    fontSize: 11,
    fontWeight: "800",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  badgeDeduct: {
    backgroundColor: "#7f1d1d",
    color: "#fca5a5",
  },
  badgeExempt: {
    backgroundColor: "#065f46",
    color: "#6ee7b7",
  },
  statRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginVertical: 2,
  },
  divider: {
    borderTopWidth: 1,
    borderTopColor: "#334155",
    paddingTop: 6,
    marginTop: 4,
  },
  statLabel: {
    fontSize: 12,
    color: "#94a3b8",
  },
  valRed: {
    fontSize: 13,
    color: "#f87171",
    fontWeight: "700",
  },
  valGreen: {
    fontSize: 13,
    color: "#4ade80",
    fontWeight: "700",
  },
  valWhite: {
    fontSize: 13,
    color: "#f8fafc",
    fontWeight: "700",
  },
  valGray: {
    fontSize: 11,
    color: "#94a3b8",
  },
  instructionsBox: {
    backgroundColor: "#090d16",
    borderRadius: 8,
    padding: 8,
  },
  instructionText: {
    color: "#cbd5e1",
    fontSize: 11,
    lineHeight: 15,
    marginVertical: 1,
  },
});

