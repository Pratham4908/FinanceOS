import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, Switch, TouchableOpacity } from "react-native";
import {
  evaluatePordAccountStatus,
  PORD_CURRENT_INTEREST_RATE,
  PORD_DEFAULT_FEE_PER_100,
  PORD_MAX_CONSECUTIVE_DEFAULTS,
} from "@/lib/pordDefaultFeeAndExtensionRules";

export function PordDefaultFeeCard() {
  const [denomInput, setDenomInput] = useState<string>("5000");
  const [monthsSoFarInput, setMonthsSoFarInput] = useState<string>("18");
  const [defaultsInput, setDefaultsInput] = useState<string>("2");
  const [withinGrace, setWithinGrace] = useState<boolean>(true);

  const denom = parseFloat(denomInput) || 500;
  const monthsSoFar = parseInt(monthsSoFarInput, 10) || 0;
  const defaults = parseInt(defaultsInput, 10) || 0;

  const result = evaluatePordAccountStatus({
    monthlyDenomination: denom,
    monthsDepositedSoFar: monthsSoFar,
    consecutiveDefaultMonths: defaults,
    isRevivalWithinTwoMonths: withinGrace,
    requestingLoan: true,
  });

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 304 • POST OFFICE 5-YR RD</Text>
        </View>
        <Text style={styles.headerSubtitle}>{PORD_CURRENT_INTEREST_RATE}% Quarterly Yield</Text>
      </View>

      <Text style={styles.title}>Post Office RD Default Fee & Revival Sentinel</Text>
      <Text style={styles.description}>
        Tracks Rule 6 default fee of ₹1.00 per ₹100 denomination per month. Warns against 4-month consecutive
        discontinuity and validates 2-month revival grace and 50% loan eligibility.
      </Text>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Monthly Deposit (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={denomInput}
            onChangeText={setDenomInput}
            placeholder="5000"
            placeholderTextColor="#64748b"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Months Paid So Far</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={monthsSoFarInput}
            onChangeText={setMonthsSoFarInput}
            placeholder="18"
            placeholderTextColor="#64748b"
          />
        </View>
      </View>

      <View style={styles.inputRow}>
        <Text style={styles.label}>Consecutive Default Months: </Text>
        <TextInput
          style={[styles.input, styles.shortInput]}
          keyboardType="numeric"
          value={defaultsInput}
          onChangeText={setDefaultsInput}
          placeholder="2"
          placeholderTextColor="#64748b"
        />
        <Text style={styles.defaultHint}>(Max 4 before disconnect)</Text>
      </View>

      {defaults >= 4 && (
        <View style={styles.toggleRow}>
          <Text style={styles.toggleLabel}>Within 2-Month Revival Grace Window:</Text>
          <Switch
            value={withinGrace}
            onValueChange={setWithinGrace}
            thumbColor={withinGrace ? "#34d399" : "#ef4444"}
          />
        </View>
      )}

      <View style={styles.resultBox}>
        <View style={styles.resHeaderRow}>
          <Text style={styles.resHeaderTitle}>Account Status:</Text>
          <Text
            style={[
              styles.rateBadge,
              result.isAccountActive
                ? result.isAccountDiscontinued
                  ? styles.badgeRevivable
                  : styles.badgeActive
                : styles.badgeClosed,
            ]}
          >
            {result.isAccountActive
              ? result.isAccountDiscontinued
                ? "DISCONTINUED (REVIVABLE)"
                : "ACTIVE"
              : "PERMANENTLY DISCONTINUED"}
          </Text>
        </View>

        <View style={styles.statRow}>
          <Text style={styles.statLabel}>Default Fee Due (₹1/₹100):</Text>
          <Text style={result.totalDefaultFeeDue > 0 ? styles.valRed : styles.valGreen}>
            ₹{result.totalDefaultFeeDue.toLocaleString("en-IN")}
          </Text>
        </View>

        <View style={styles.statRow}>
          <Text style={styles.statLabel}>Total Cost to Regularize:</Text>
          <Text style={styles.valWhite}>
            ₹{result.totalAmountToPayForRevival.toLocaleString("en-IN")}
          </Text>
        </View>

        <View style={[styles.statRow, styles.divider]}>
          <Text style={styles.statLabel}>50% Loan Limit (Rate: {result.loanInterestRatePercent}%):</Text>
          <Text style={styles.valBlue}>
            ₹{result.maximumLoanAllowed.toLocaleString("en-IN")}
          </Text>
        </View>
      </View>

      <View style={styles.rulesBox}>
        {result.ruleExplanation.map((expl, idx) => (
          <Text key={idx} style={styles.ruleText}>
            • {expl}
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
    backgroundColor: "#78350f",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  tagText: {
    color: "#fde047",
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
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  shortInput: {
    width: 60,
    marginHorizontal: 8,
  },
  defaultHint: {
    fontSize: 10,
    color: "#64748b",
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
  badgeActive: {
    backgroundColor: "#065f46",
    color: "#6ee7b7",
  },
  badgeRevivable: {
    backgroundColor: "#854d0e",
    color: "#fde047",
  },
  badgeClosed: {
    backgroundColor: "#7f1d1d",
    color: "#fca5a5",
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
    fontSize: 13,
    color: "#38bdf8",
    fontWeight: "700",
  },
  rulesBox: {
    backgroundColor: "#090d16",
    borderRadius: 8,
    padding: 8,
  },
  ruleText: {
    color: "#cbd5e1",
    fontSize: 11,
    lineHeight: 15,
    marginVertical: 1,
  },
});

