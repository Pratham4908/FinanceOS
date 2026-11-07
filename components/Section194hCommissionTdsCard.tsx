import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, Switch, TouchableOpacity } from "react-native";
import {
  evaluateSection194hCommissionTds,
  SEC_194H_ANNUAL_THRESHOLD,
  SEC_194H_OLD_RATE,
  SEC_194H_BUDGET_2024_NEW_RATE,
} from "@/lib/section194hCommissionTdsRules";

export function Section194hCommissionTdsCard() {
  const [paymentInput, setPaymentInput] = useState<string>("50000");
  const [priorFyInput, setPriorFyInput] = useState<string>("0");
  const [isPostOct2024, setIsPostOct2024] = useState<boolean>(true);
  const [isInsurance, setIsInsurance] = useState<boolean>(false);
  const [isSecurities, setIsSecurities] = useState<boolean>(false);
  const [isSmallIndividualPayer, setIsSmallIndividualPayer] = useState<boolean>(false);
  const [hasValidPan, setHasValidPan] = useState<boolean>(true);

  const payment = parseFloat(paymentInput) || 0;
  const prior = parseFloat(priorFyInput) || 0;

  const result = evaluateSection194hCommissionTds({
    paymentAmount: payment,
    cumulativeFyCommissionPaid: prior,
    isInsuranceCommission: isInsurance,
    isSecuritiesBrokerage: isSecurities,
    paymentDateIso: isPostOct2024 ? "2024-11-01" : "2024-06-01",
    payerIsIndividualOrHuf: isSmallIndividualPayer,
    payerExceeded44abTurnoverInPrecedingFy: !isSmallIndividualPayer,
    hasValidPan,
  });

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 294 • SEC 194H</Text>
        </View>
        <Text style={styles.headerSubtitle}>Budget 2024 Reduced 2% Rate</Text>
      </View>

      <Text style={styles.title}>Commission & Brokerage TDS Sentinel</Text>
      <Text style={styles.description}>
        Tracks Section 194H withholding on agency, loan referral, and real estate brokerage. Incorporates
        the Budget 2024 reduction from 5% to 2% (w.e.f. 1 Oct 2024) and ₹15,000 exemption limit.
      </Text>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Commission Invoice (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={paymentInput}
            onChangeText={setPaymentInput}
            placeholder="50000"
            placeholderTextColor="#64748b"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Prior FY Payouts (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={priorFyInput}
            onChangeText={setPriorFyInput}
            placeholder="0"
            placeholderTextColor="#64748b"
          />
        </View>
      </View>

      <View style={styles.toggleRow}>
        <Text style={styles.toggleLabel}>Payment on/after 1 Oct 2024 (2% rate):</Text>
        <Switch
          value={isPostOct2024}
          onValueChange={setIsPostOct2024}
          thumbColor={isPostOct2024 ? "#38bdf8" : "#94a3b8"}
        />
      </View>

      <View style={styles.toggleRow}>
        <Text style={styles.toggleLabel}>Insurance Commission (Covered u/s 194D):</Text>
        <Switch
          value={isInsurance}
          onValueChange={setIsInsurance}
          thumbColor={isInsurance ? "#f59e0b" : "#94a3b8"}
        />
      </View>

      <View style={styles.toggleRow}>
        <Text style={styles.toggleLabel}>Securities Brokerage (Statutory Exempt):</Text>
        <Switch
          value={isSecurities}
          onValueChange={setIsSecurities}
          thumbColor={isSecurities ? "#34d399" : "#94a3b8"}
        />
      </View>

      <View style={styles.toggleRow}>
        <Text style={styles.toggleLabel}>Small Individual Payer (Turnover ≤ ₹1 Cr):</Text>
        <Switch
          value={isSmallIndividualPayer}
          onValueChange={setIsSmallIndividualPayer}
          thumbColor={isSmallIndividualPayer ? "#a855f7" : "#94a3b8"}
        />
      </View>

      <View style={styles.toggleRow}>
        <Text style={styles.toggleLabel}>Valid Broker PAN Available:</Text>
        <Switch
          value={hasValidPan}
          onValueChange={setHasValidPan}
          thumbColor={hasValidPan ? "#38bdf8" : "#ef4444"}
        />
      </View>

      <View style={styles.resultBox}>
        <View style={styles.resHeaderRow}>
          <Text style={styles.resHeaderTitle}>Withholding Result:</Text>
          <Text
            style={[
              styles.rateBadge,
              result.isTdsApplicable ? styles.badgeDeduct : styles.badgeExempt,
            ]}
          >
            {result.isTdsApplicable
              ? `DEDUCT @ ${result.applicableTdsRatePercent}%`
              : "0% NIL EXEMPT"}
          </Text>
        </View>

        <View style={styles.statRow}>
          <Text style={styles.statLabel}>TDS Amount:</Text>
          <Text style={result.isTdsApplicable ? styles.valRed : styles.valGreen}>
            ₹{result.tdsAmount.toLocaleString("en-IN")}
          </Text>
        </View>

        <View style={styles.statRow}>
          <Text style={styles.statLabel}>Net Disbursal to Broker:</Text>
          <Text style={styles.valWhite}>₹{result.netPayableToBroker.toLocaleString("en-IN")}</Text>
        </View>

        <View style={[styles.statRow, styles.divider]}>
          <Text style={styles.statLabel}>Cumulative FY Commission:</Text>
          <Text style={styles.valGray}>
            ₹{result.cumulativeFyTotal.toLocaleString("en-IN")} (Threshold: ₹
            {SEC_194H_ANNUAL_THRESHOLD.toLocaleString("en-IN")})
          </Text>
        </View>

        {result.exemptionReason && (
          <View style={styles.exemptionNotice}>
            <Text style={styles.exemptionText}>ℹ️ {result.exemptionReason}</Text>
          </View>
        )}
      </View>

      <View style={styles.statutoryBox}>
        {result.statutoryProvisions.map((item, idx) => (
          <Text key={idx} style={styles.statutoryText}>
            • {item}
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
    backgroundColor: "#065f46",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  tagText: {
    color: "#34d399",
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
  exemptionNotice: {
    backgroundColor: "#064e3b",
    borderRadius: 6,
    padding: 8,
    marginTop: 6,
  },
  exemptionText: {
    color: "#6ee7b7",
    fontSize: 11,
    lineHeight: 15,
  },
  statutoryBox: {
    backgroundColor: "#090d16",
    borderRadius: 8,
    padding: 8,
  },
  statutoryText: {
    color: "#cbd5e1",
    fontSize: 11,
    lineHeight: 15,
    marginVertical: 1,
  },
});

