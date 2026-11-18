import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, Switch, TouchableOpacity } from "react-native";
import {
  evaluateSection80eEducationLoan,
  SEC_80E_MAX_CONSECUTIVE_YEARS,
} from "@/lib/section80eEducationLoanRules";

export function Section80eEducationLoanCard() {
  const [interestInput, setInterestInput] = useState<string>("340000");
  const [principalInput, setPrincipalInput] = useState<string>("200000");
  const [yearNumberInput, setYearNumberInput] = useState<string>("4");
  const [isFinInst, setIsFinInst] = useState<boolean>(true);
  const [isHigherEdu, setIsHigherEdu] = useState<boolean>(true);

  const interest = parseFloat(interestInput) || 0;
  const principal = parseFloat(principalInput) || 0;
  const yearNumber = parseInt(yearNumberInput, 10) || 1;

  const result = evaluateSection80eEducationLoan({
    isIndividualBorrower: true,
    annualInterestPaidInFy: interest,
    principalRepaidInFy: principal,
    consecutiveYearOfClaim: yearNumber,
    isFromApprovedFinancialInstitution: isFinInst,
    isForHigherEducation: isHigherEdu,
  });

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 312 • SEC 80E</Text>
        </View>
        <Text style={styles.headerSubtitle}>Unlimited Interest Shelter</Text>
      </View>

      <Text style={styles.title}>Education Loan 100% Interest Deduction</Text>
      <Text style={styles.description}>
        Section 80E allows UNLIMITED tax deduction for interest paid on higher education loans for up to
        8 consecutive assessment years. Course in India or abroad; no upper monetary cap!
      </Text>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Annual Interest Paid (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={interestInput}
            onChangeText={setInterestInput}
            placeholder="340000"
            placeholderTextColor="#64748b"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Principal Repaid (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={principalInput}
            onChangeText={setPrincipalInput}
            placeholder="200000"
            placeholderTextColor="#64748b"
          />
        </View>
      </View>

      <View style={styles.inputRow}>
        <Text style={styles.label}>Consecutive Year of Claim (1-8): </Text>
        <TextInput
          style={[styles.input, styles.shortInput]}
          keyboardType="numeric"
          value={yearNumberInput}
          onChangeText={setYearNumberInput}
          placeholder="4"
          placeholderTextColor="#64748b"
        />
        <Text style={styles.yearHint}>(Max 8 years)</Text>
      </View>

      <View style={styles.toggleRow}>
        <Text style={styles.toggleLabel}>Loan from Bank / Approved NBFC:</Text>
        <Switch
          value={isFinInst}
          onValueChange={setIsFinInst}
          thumbColor={isFinInst ? "#34d399" : "#ef4444"}
        />
      </View>

      <View style={styles.toggleRow}>
        <Text style={styles.toggleLabel}>Course is for Higher Education:</Text>
        <Switch
          value={isHigherEdu}
          onValueChange={setIsHigherEdu}
          thumbColor={isHigherEdu ? "#38bdf8" : "#ef4444"}
        />
      </View>

      <View style={styles.resultBox}>
        <View style={styles.resHeaderRow}>
          <Text style={styles.resHeaderTitle}>Section 80E Status:</Text>
          <Text
            style={[
              styles.rateBadge,
              result.isEligibleForSection80E ? styles.badgeApproved : styles.badgeDenied,
            ]}
          >
            {result.isEligibleForSection80E
              ? `ELIGIBLE (YEAR ${yearNumber} OF 8)`
              : "DISQUALIFIED"}
          </Text>
        </View>

        <View style={styles.statRow}>
          <Text style={styles.statLabel}>100% Deductible Interest:</Text>
          <Text style={styles.valGreen}>
            ₹{result.deductibleInterestAmount.toLocaleString("en-IN")} (No Upper Cap!)
          </Text>
        </View>

        <View style={styles.statRow}>
          <Text style={styles.statLabel}>Eligible Years Remaining:</Text>
          <Text style={styles.valBlue}>{result.remainingEligibleYears} years left</Text>
        </View>

        <View style={[styles.statRow, styles.divider]}>
          <Text style={styles.statLabel}>Principal (Non-Deductible u/s 80E):</Text>
          <Text style={styles.valGray}>
            ₹{result.nonDeductiblePrincipalAmount.toLocaleString("en-IN")}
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
          {result.statutoryAdvisory.map((item, idx) => (
            <Text key={idx} style={styles.summaryText}>
              ✓ {item}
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
    backgroundColor: "#047857",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  tagText: {
    color: "#6ee7b7",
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
  yearHint: {
    fontSize: 11,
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
  valBlue: {
    fontSize: 13,
    color: "#38bdf8",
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

