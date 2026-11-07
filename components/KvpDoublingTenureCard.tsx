import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from "react-native";
import {
  calculateKvpMaturityAndExit,
  KVP_MATURITY_MONTHS,
  KVP_ANNUAL_INTEREST_RATE,
} from "@/lib/kvpDoublingTenureRules";

export function KvpDoublingTenureCard() {
  const [depositInput, setDepositInput] = useState<string>("100000");
  const [monthsInput, setMonthsInput] = useState<string>("60");

  const deposit = parseFloat(depositInput) || 0;
  const months = parseInt(monthsInput, 10) || 0;

  const result = calculateKvpMaturityAndExit({
    depositAmount: deposit,
    holdingMonthsElapsed: months,
  });

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 291 • KVP (INDIA POST)</Text>
        </View>
        <Text style={styles.headerSubtitle}>2x Doubling at 115 Mos</Text>
      </View>

      <Text style={styles.title}>Kisan Vikas Patra Doubling & Exit Sentinel</Text>
      <Text style={styles.description}>
        Sovereign 7.5% annual compounding doubles principal in 115 months (9y 7m). Evaluates Rule 7
        premature encashment table after 30-month statutory lock-in.
      </Text>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Deposit Amount (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={depositInput}
            onChangeText={setDepositInput}
            placeholder="100000"
            placeholderTextColor="#64748b"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Months Elapsed (0-115)</Text>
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

      <View style={styles.statBox}>
        <View style={styles.statCol}>
          <Text style={styles.statLabel}>MATURITY VALUE</Text>
          <Text style={styles.statBigVal}>₹{result.maturityAmount.toLocaleString("en-IN")}</Text>
          <Text style={styles.statSub}>At month {KVP_MATURITY_MONTHS} (Exact 2x)</Text>
        </View>
        <View style={styles.statCol}>
          <Text style={styles.statLabel}>CURRENT VALUE (MO {months})</Text>
          <Text style={styles.statBigValGreen}>
            ₹{result.currentRedemptionValue.toLocaleString("en-IN")}
          </Text>
          <Text style={styles.statSub}>
            Accrued Int: +₹{result.accruedInterestSoFar.toLocaleString("en-IN")}
          </Text>
        </View>
      </View>

      <View style={styles.exitBox}>
        <View style={styles.exitHeaderRow}>
          <Text style={styles.exitTitle}>Rule 7 Premature Status:</Text>
          <Text
            style={[
              styles.exitBadge,
              result.canPrematurelyExit ? styles.badgePermitted : styles.badgeLocked,
            ]}
          >
            {result.canPrematurelyExit ? "WITHDRAWABLE" : "LOCKED (< 30 MOS)"}
          </Text>
        </View>
        <Text style={styles.exitText}>{result.prematureExitRule}</Text>
      </View>

      <View style={styles.taxBox}>
        <Text style={styles.taxText}>📌 {result.taxGuidance}</Text>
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
    marginBottom: 12,
  },
  inputsGrid: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 10,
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
  statBox: {
    flexDirection: "row",
    backgroundColor: "#1e293b",
    borderRadius: 10,
    padding: 12,
    marginVertical: 6,
    gap: 10,
  },
  statCol: {
    flex: 1,
    alignItems: "center",
  },
  statLabel: {
    fontSize: 9,
    color: "#94a3b8",
    fontWeight: "700",
    letterSpacing: 0.6,
  },
  statBigVal: {
    fontSize: 18,
    color: "#38bdf8",
    fontWeight: "800",
    marginVertical: 2,
  },
  statBigValGreen: {
    fontSize: 18,
    color: "#4ade80",
    fontWeight: "800",
    marginVertical: 2,
  },
  statSub: {
    fontSize: 10,
    color: "#cbd5e1",
    textAlign: "center",
  },
  exitBox: {
    backgroundColor: "#182234",
    borderRadius: 8,
    padding: 10,
    marginVertical: 6,
  },
  exitHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  exitTitle: {
    color: "#f8fafc",
    fontSize: 12,
    fontWeight: "600",
  },
  exitBadge: {
    fontSize: 10,
    fontWeight: "800",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  badgePermitted: {
    backgroundColor: "#065f46",
    color: "#6ee7b7",
  },
  badgeLocked: {
    backgroundColor: "#7f1d1d",
    color: "#fca5a5",
  },
  exitText: {
    color: "#94a3b8",
    fontSize: 11,
    lineHeight: 15,
  },
  taxBox: {
    backgroundColor: "#090d16",
    borderRadius: 6,
    padding: 8,
    marginTop: 4,
  },
  taxText: {
    color: "#cbd5e1",
    fontSize: 11,
    lineHeight: 15,
  },
});

