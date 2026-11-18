import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, Switch, TouchableOpacity } from "react-native";
import {
  evaluateSection194kDividendTds,
  SEC_194K_STATUTORY_THRESHOLD,
  SEC_194K_STANDARD_RATE,
} from "@/lib/section194kMfDividendTdsRules";

export function Section194kMfDividendTdsCard() {
  const [amcName, setAmcName] = useState<string>("SBI Mutual Fund");
  const [dividendInput, setDividendInput] = useState<string>("12000");
  const [priorInput, setPriorInput] = useState<string>("0");
  const [isCapitalGain, setIsCapitalGain] = useState<boolean>(false);
  const [hasForm15G, setHasForm15G] = useState<boolean>(false);
  const [hasValidPan, setHasValidPan] = useState<boolean>(true);

  const dividend = parseFloat(dividendInput) || 0;
  const prior = parseFloat(priorInput) || 0;

  const result = evaluateSection194kDividendTds({
    mutualFundAmcName: amcName,
    dividendAmountToCredit: dividend,
    priorDividendsPaidBySameAmcInFy: prior,
    isCapitalGainsRedemption: isCapitalGain,
    hasSubmittedForm15Gor15H: hasForm15G,
    hasValidPan,
  });

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 310 • SEC 194K</Text>
        </View>
        <Text style={styles.headerSubtitle}>MF Dividend 10% TDS</Text>
      </View>

      <Text style={styles.title}>Mutual Fund Dividend &amp; Section 194K Sentinel</Text>
      <Text style={styles.description}>
        Tracks 10% TDS on mutual fund IDCW/dividend payouts exceeding ₹5,000/year per AMC.
        Capital gains on unit redemptions are explicitly exempt from Section 194K.
      </Text>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>AMC / Fund House</Text>
          <TextInput
            style={styles.input}
            value={amcName}
            onChangeText={setAmcName}
            placeholder="SBI Mutual Fund"
            placeholderTextColor="#64748b"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Dividend to Credit (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={dividendInput}
            onChangeText={setDividendInput}
            placeholder="12000"
            placeholderTextColor="#64748b"
          />
        </View>
      </View>

      <View style={styles.toggleRow}>
        <Text style={styles.toggleLabel}>Capital Gain Redemption (Exempt u/s 194K):</Text>
        <Switch
          value={isCapitalGain}
          onValueChange={setIsCapitalGain}
          thumbColor={isCapitalGain ? "#34d399" : "#94a3b8"}
        />
      </View>

      <View style={styles.toggleRow}>
        <Text style={styles.toggleLabel}>Form 15G / 15H Submitted to AMC:</Text>
        <Switch
          value={hasForm15G}
          onValueChange={setHasForm15G}
          thumbColor={hasForm15G ? "#34d399" : "#94a3b8"}
        />
      </View>

      <View style={styles.toggleRow}>
        <Text style={styles.toggleLabel}>Valid Investor PAN Quoted:</Text>
        <Switch
          value={hasValidPan}
          onValueChange={setHasValidPan}
          thumbColor={hasValidPan ? "#38bdf8" : "#ef4444"}
        />
      </View>

      <View style={styles.resultBox}>
        <View style={styles.resHeaderRow}>
          <Text style={styles.resHeaderTitle}>Withholding Mandate:</Text>
          <Text
            style={[
              styles.rateBadge,
              result.isTdsApplicable ? styles.badgeDeduct : styles.badgeExempt,
            ]}
          >
            {result.isTdsApplicable
              ? `DEDUCT ${result.tdsRatePercent}% TDS`
              : "0% NIL TDS EXEMPT"}
          </Text>
        </View>

        <View style={styles.statRow}>
          <Text style={styles.statLabel}>TDS Amount:</Text>
          <Text style={result.isTdsApplicable ? styles.valRed : styles.valGreen}>
            ₹{result.tdsAmount.toLocaleString("en-IN")}
          </Text>
        </View>

        <View style={styles.statRow}>
          <Text style={styles.statLabel}>Net Dividend Disbursed to Bank:</Text>
          <Text style={styles.valWhite}>
            ₹{result.netDividendPayable.toLocaleString("en-IN")}
          </Text>
        </View>

        <View style={[styles.statRow, styles.divider]}>
          <Text style={styles.statLabel}>Cumulative FY Dividends (from {amcName}):</Text>
          <Text style={styles.valBlue}>
            ₹{result.cumulativeDividendsFromAmcInFy.toLocaleString("en-IN")} (Threshold: ₹
            {SEC_194K_STATUTORY_THRESHOLD.toLocaleString("en-IN")})
          </Text>
        </View>
      </View>

      <View style={styles.notesBox}>
        {result.legalAnalysis.map((item, idx) => (
          <Text key={idx} style={styles.noteText}>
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
    fontSize: 10,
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
  valBlue: {
    fontSize: 12,
    color: "#38bdf8",
    fontWeight: "600",
  },
  notesBox: {
    backgroundColor: "#090d16",
    borderRadius: 8,
    padding: 8,
  },
  noteText: {
    color: "#cbd5e1",
    fontSize: 11,
    lineHeight: 15,
    marginVertical: 1,
  },
});

