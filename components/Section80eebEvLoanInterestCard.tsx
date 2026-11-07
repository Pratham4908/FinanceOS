import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, Switch, TouchableOpacity } from "react-native";
import {
  evaluateSection80eebDeduction,
  SEC_80EEB_MAX_DEDUCTION,
} from "@/lib/section80eebEvLoanInterestRules";

export function Section80eebEvLoanInterestCard() {
  const [sanctionDateInput, setSanctionDateInput] = useState<string>("2021-09-15");
  const [interestInput, setInterestInput] = useState<string>("160000");
  const [isEv, setIsEv] = useState<boolean>(true);
  const [isFinInst, setIsFinInst] = useState<boolean>(true);
  const [isBusinessExp, setIsBusinessExp] = useState<boolean>(false);

  const interest = parseFloat(interestInput) || 0;

  const result = evaluateSection80eebDeduction({
    isIndividual: true,
    loanSanctionDateIso: sanctionDateInput,
    isElectricVehicle: isEv,
    isLoanFromFinancialInstitutionOrNbfc: isFinInst,
    annualInterestPayable: interest,
    isClaimedAsBusinessExpense: isBusinessExp,
  });

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 303 • SEC 80EEB</Text>
        </View>
        <Text style={styles.headerSubtitle}>₹1.5 Lakhs EV Interest Cap</Text>
      </View>

      <Text style={styles.title}>Electric Vehicle Loan Interest Deduction</Text>
      <Text style={styles.description}>
        Deduction up to ₹1,50,000 per financial year for interest paid on EV loans (2-wheeler, 3-wheeler,
        or 4-wheeler) sanctioned between 1 April 2019 and 31 March 2023.
      </Text>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Annual EV Loan Interest (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={interestInput}
            onChangeText={setInterestInput}
            placeholder="160000"
            placeholderTextColor="#64748b"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Loan Sanction Date</Text>
          <TextInput
            style={styles.input}
            value={sanctionDateInput}
            onChangeText={setSanctionDateInput}
            placeholder="YYYY-MM-DD"
            placeholderTextColor="#64748b"
          />
        </View>
      </View>

      <View style={styles.toggleRow}>
        <Text style={styles.toggleLabel}>Vehicle is 100% Electric (Battery Powered):</Text>
        <Switch
          value={isEv}
          onValueChange={setIsEv}
          thumbColor={isEv ? "#34d399" : "#ef4444"}
        />
      </View>

      <View style={styles.toggleRow}>
        <Text style={styles.toggleLabel}>Loan from Bank / Registered NBFC:</Text>
        <Switch
          value={isFinInst}
          onValueChange={setIsFinInst}
          thumbColor={isFinInst ? "#38bdf8" : "#ef4444"}
        />
      </View>

      <View style={styles.toggleRow}>
        <Text style={styles.toggleLabel}>Claimed as Business Expense (Conflict):</Text>
        <Switch
          value={isBusinessExp}
          onValueChange={setIsBusinessExp}
          thumbColor={isBusinessExp ? "#ef4444" : "#94a3b8"}
        />
      </View>

      <View style={styles.resultBox}>
        <View style={styles.resHeaderRow}>
          <Text style={styles.resHeaderTitle}>Section 80EEB Status:</Text>
          <Text
            style={[
              styles.rateBadge,
              result.isEligibleForSection80EEB ? styles.badgeApproved : styles.badgeDenied,
            ]}
          >
            {result.isEligibleForSection80EEB ? "DEDUCTION ELIGIBLE" : "DISQUALIFIED"}
          </Text>
        </View>

        <View style={styles.statRow}>
          <Text style={styles.statLabel}>Deduction Claimed This FY:</Text>
          <Text style={styles.valGreen}>
            ₹{result.deductionAllowedUnder80EEB.toLocaleString("en-IN")} / ₹
            {SEC_80EEB_MAX_DEDUCTION.toLocaleString("en-IN")}
          </Text>
        </View>

        <View style={[styles.statRow, styles.divider]}>
          <Text style={styles.statLabel}>Unutilized Interest Spillover:</Text>
          <Text style={styles.valGray}>
            ₹{result.unutilizedInterest.toLocaleString("en-IN")}
          </Text>
        </View>
      </View>

      {result.disqualificationReasons.length > 0 ? (
        <View style={styles.errorBox}>
          {result.disqualificationReasons.map((reason, idx) => (
            <Text key={idx} style={styles.errorText}>
              ⚠️ {reason}
            </Text>
          ))}
        </View>
      ) : (
        <View style={styles.summaryBox}>
          {result.statutorySummary.map((sum, idx) => (
            <Text key={idx} style={styles.summaryText}>
              ✓ {sum}
            </Text>
          ))}
        </View>
      )}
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
  badgeApproved: {
    backgroundColor: "#065f46",
    color: "#6ee7b7",
  },
  badgeDenied: {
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
  valGreen: {
    fontSize: 13,
    color: "#4ade80",
    fontWeight: "700",
  },
  valGray: {
    fontSize: 12,
    color: "#94a3b8",
  },
  errorBox: {
    backgroundColor: "#7f1d1d",
    borderRadius: 8,
    padding: 8,
  },
  errorText: {
    color: "#fca5a5",
    fontSize: 11,
    lineHeight: 15,
    marginVertical: 1,
  },
  summaryBox: {
    backgroundColor: "#064e3b",
    borderRadius: 8,
    padding: 8,
  },
  summaryText: {
    color: "#a7f3d0",
    fontSize: 11,
    lineHeight: 15,
    marginVertical: 1,
  },
});
