import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, Switch, TouchableOpacity } from "react-native";
import {
  calculateSection80ddbDeduction,
  SEC_80DDB_NON_SENIOR_CAP,
  SEC_80DDB_SENIOR_CAP,
} from "@/lib/section80ddbCriticalIllnessRules";

export function Section80ddbCriticalIllnessCard() {
  const [patientAgeInput, setPatientAgeInput] = useState<string>("68");
  const [expenseInput, setExpenseInput] = useState<string>("150000");
  const [insuranceInput, setInsuranceInput] = useState<string>("40000");
  const [employerInput, setEmployerInput] = useState<string>("0");
  const [isRule11DD, setIsRule11DD] = useState<boolean>(true);
  const [hasPrescription, setHasPrescription] = useState<boolean>(true);
  const [isResident, setIsResident] = useState<boolean>(true);

  const age = parseInt(patientAgeInput, 10) || 45;
  const expense = parseFloat(expenseInput) || 0;
  const insurance = parseFloat(insuranceInput) || 0;
  const employer = parseFloat(employerInput) || 0;

  const result = calculateSection80ddbDeduction({
    patientAge: age,
    isPatientResident: isResident,
    actualMedicalExpenditurePaid: expense,
    insuranceClaimReceived: insurance,
    employerMedicalReimbursement: employer,
    hasSpecialistPrescription: hasPrescription,
    isSpecifiedDiseaseUnderRule11DD: isRule11DD,
  });

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 306 • SEC 80DDB</Text>
        </View>
        <Text style={styles.headerSubtitle}>₹40k / ₹1L Senior Cap</Text>
      </View>

      <Text style={styles.title}>Critical Illness Medical Treatment Deduction</Text>
      <Text style={styles.description}>
        Tax deduction for treatment of specified diseases (Cancer, Renal failure, Neurological) under
        Rule 11DD. Statutory cap of ₹40,000 (Non-senior) or ₹1,00,000 (Senior), reduced by insurance claims.
      </Text>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Patient Age</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={patientAgeInput}
            onChangeText={setPatientAgeInput}
            placeholder="68"
            placeholderTextColor="#64748b"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Medical Expenses Paid (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={expenseInput}
            onChangeText={setExpenseInput}
            placeholder="150000"
            placeholderTextColor="#64748b"
          />
        </View>
      </View>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Insurance Claim Received (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={insuranceInput}
            onChangeText={setInsuranceInput}
            placeholder="40000"
            placeholderTextColor="#64748b"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Employer Reimbursement (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={employerInput}
            onChangeText={setEmployerInput}
            placeholder="0"
            placeholderTextColor="#64748b"
          />
        </View>
      </View>

      <View style={styles.toggleRow}>
        <Text style={styles.toggleLabel}>Disease Specified under Rule 11DD:</Text>
        <Switch
          value={isRule11DD}
          onValueChange={setIsRule11DD}
          thumbColor={isRule11DD ? "#34d399" : "#ef4444"}
        />
      </View>

      <View style={styles.toggleRow}>
        <Text style={styles.toggleLabel}>Specialist Prescription (Form 10-I):</Text>
        <Switch
          value={hasPrescription}
          onValueChange={setHasPrescription}
          thumbColor={hasPrescription ? "#38bdf8" : "#ef4444"}
        />
      </View>

      <View style={styles.resultBox}>
        <View style={styles.resHeaderRow}>
          <Text style={styles.resHeaderTitle}>Section 80DDB Status:</Text>
          <Text
            style={[
              styles.rateBadge,
              result.isEligibleForDeduction ? styles.badgeApproved : styles.badgeDenied,
            ]}
          >
            {result.isEligibleForDeduction
              ? `ELIGIBLE (${result.isSeniorCitizenPatient ? "SENIOR" : "NON-SENIOR"})`
              : "DISQUALIFIED"}
          </Text>
        </View>

        <View style={styles.statRow}>
          <Text style={styles.statLabel}>Statutory Deduction Allowed:</Text>
          <Text style={styles.valGreen}>
            ₹{result.netAllowableDeduction.toLocaleString("en-IN")} / ₹
            {result.statutoryCeilingLimit.toLocaleString("en-IN")}
          </Text>
        </View>

        <View style={styles.statRow}>
          <Text style={styles.statLabel}>Insurance / Employer Recovery:</Text>
          <Text style={styles.valRed}>
            - ₹{result.totalInsuranceAndEmployerReimbursement.toLocaleString("en-IN")}
          </Text>
        </View>

        <View style={[styles.statRow, styles.divider]}>
          <Text style={styles.statLabel}>Net Taxable Relief Base:</Text>
          <Text style={styles.valWhite}>
            ₹{result.netAllowableDeduction.toLocaleString("en-IN")}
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
          {result.statutoryGuidelines.map((g, idx) => (
            <Text key={idx} style={styles.summaryText}>
              ✓ {g}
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
    backgroundColor: "#7f1d1d",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  tagText: {
    color: "#fca5a5",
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
  valRed: {
    fontSize: 12,
    color: "#f87171",
  },
  valWhite: {
    fontSize: 13,
    color: "#f8fafc",
    fontWeight: "700",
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

