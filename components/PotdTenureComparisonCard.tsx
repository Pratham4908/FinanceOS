import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from "react-native";
import {
  calculatePotdComparison,
  PotdTenureType,
  POTD_RATES,
} from "@/lib/potdTenureComparisonRules";

export function PotdTenureComparisonCard() {
  const [tenure, setTenure] = useState<PotdTenureType>(5);
  const [depositInput, setDepositInput] = useState<string>("150000");
  const [monthsInput, setMonthsInput] = useState<string>("60");

  const deposit = parseFloat(depositInput) || 0;
  const months = parseInt(monthsInput, 10) || 0;

  const result = calculatePotdComparison({
    depositAmount: deposit,
    tenureYears: tenure,
    monthsElapsedBeforeExit: months,
  });

  const tenures: PotdTenureType[] = [1, 2, 3, 5];

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 311 • POTD (INDIA POST)</Text>
        </View>
        <Text style={styles.headerSubtitle}>Quarterly Compounding</Text>
      </View>

      <Text style={styles.title}>Post Office Time Deposit (POTD) Comparison</Text>
      <Text style={styles.description}>
        1, 2, 3, vs 5-Year Tenures. Compounded quarterly and paid annually. Only the 5-Year deposit
        qualifies for Section 80C tax deduction (1-3 yrs do not qualify).
      </Text>

      <View style={styles.tenureRow}>
        {tenures.map((t) => (
          <TouchableOpacity
            key={t}
            style={[styles.tenureBtn, tenure === t && styles.tenureBtnActive]}
            onPress={() => {
              setTenure(t);
              setMonthsInput((t * 12).toString());
            }}
          >
            <Text style={[styles.tenureBtnText, tenure === t && styles.tenureBtnTextActive]}>
              {t}-Year ({POTD_RATES[t]}%)
            </Text>
            {t === 5 && <Text style={styles.tag80c}>80C</Text>}
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Deposit Amount (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={depositInput}
            onChangeText={setDepositInput}
            placeholder="150000"
            placeholderTextColor="#64748b"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Months Elapsed (Exit Test)</Text>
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

      <View style={styles.resultBox}>
        <View style={styles.resHeaderRow}>
          <Text style={styles.resHeaderTitle}>Maturity Payout ({tenure} Years):</Text>
          <Text
            style={[
              styles.rateBadge,
              result.isEligibleForSection80C ? styles.badge80c : styles.badgeNormal,
            ]}
          >
            {result.isEligibleForSection80C ? "SEC 80C ELIGIBLE" : "NO 80C BENEFIT"}
          </Text>
        </View>

        <View style={styles.statRow}>
          <Text style={styles.statLabel}>Total Maturity Payout:</Text>
          <Text style={styles.valGreen}>
            ₹{result.totalMaturityPayout.toLocaleString("en-IN")}
          </Text>
        </View>

        <View style={styles.statRow}>
          <Text style={styles.statLabel}>Total Interest Earned:</Text>
          <Text style={styles.valBlue}>
            +₹{result.totalInterestEarned.toLocaleString("en-IN")} (Yield: {result.effectiveAnnualYieldPercent}%)
          </Text>
        </View>

        <View style={[styles.statRow, styles.divider]}>
          <Text style={styles.statLabel}>Premature Exit Status (at Month {months}):</Text>
          <Text style={styles.valWhite}>
            {result.prematureWithdrawalStatus.canWithdraw
              ? `₹${result.prematureWithdrawalStatus.payoutAmount.toLocaleString("en-IN")}`
              : "LOCKED (<6 MOS)"}
          </Text>
        </View>
      </View>

      <View style={styles.advisoryBox}>
        {result.statutoryAdvisory.map((adv, idx) => (
          <Text key={idx} style={styles.advisoryText}>
            • {adv}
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
  tenureRow: {
    flexDirection: "row",
    gap: 6,
    marginBottom: 10,
  },
  tenureBtn: {
    flex: 1,
    backgroundColor: "#1e293b",
    paddingVertical: 6,
    borderRadius: 8,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#334155",
  },
  tenureBtnActive: {
    backgroundColor: "#047857",
    borderColor: "#34d399",
  },
  tenureBtnText: {
    fontSize: 10,
    color: "#94a3b8",
    fontWeight: "700",
  },
  tenureBtnTextActive: {
    color: "#ffffff",
  },
  tag80c: {
    fontSize: 8,
    color: "#fde047",
    fontWeight: "800",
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
  badge80c: {
    backgroundColor: "#065f46",
    color: "#6ee7b7",
  },
  badgeNormal: {
    backgroundColor: "#334155",
    color: "#94a3b8",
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
  valGreen: {
    fontSize: 13,
    color: "#4ade80",
    fontWeight: "700",
  },
  valBlue: {
    fontSize: 12,
    color: "#38bdf8",
    fontWeight: "600",
  },
  valWhite: {
    fontSize: 13,
    color: "#f8fafc",
    fontWeight: "700",
  },
  advisoryBox: {
    backgroundColor: "#090d16",
    borderRadius: 8,
    padding: 8,
  },
  advisoryText: {
    color: "#cbd5e1",
    fontSize: 11,
    lineHeight: 15,
    marginVertical: 1,
  },
});

