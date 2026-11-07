import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, Switch, TouchableOpacity } from "react-native";
import {
  evaluateScssForm15hEligibility,
  SENIOR_CITIZEN_MIN_AGE,
  SEC_194A_SENIOR_THRESHOLD,
} from "@/lib/scssForm15hEligibilityRules";

export function ScssForm15hEligibilityCard() {
  const [ageInput, setAgeInput] = useState<string>("65");
  const [scssInterestInput, setScssInterestInput] = useState<string>("246000");
  const [otherIncomeInput, setOtherIncomeInput] = useState<string>("150000");
  const [deductionsInput, setDeductionsInput] = useState<string>("50000");
  const [isResident, setIsResident] = useState<boolean>(true);
  const [regime, setRegime] = useState<"OLD_REGIME" | "NEW_REGIME">("OLD_REGIME");
  const [hasValidPan, setHasValidPan] = useState<boolean>(true);

  const age = parseInt(ageInput, 10) || 60;
  const scssInt = parseFloat(scssInterestInput) || 0;
  const otherInc = parseFloat(otherIncomeInput) || 0;
  const deductions = parseFloat(deductionsInput) || 0;

  const result = evaluateScssForm15hEligibility({
    ageYears: age,
    isResident,
    annualScssInterestEarned: scssInt,
    otherTaxableIncome: otherInc,
    chapter6aDeductions: deductions,
    taxRegime: regime,
    hasValidPan,
  });

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 301 • SCSS & FORM 15H</Text>
        </View>
        <Text style={styles.headerSubtitle}>TDS Waiver Validation</Text>
      </View>

      <Text style={styles.title}>SCSS Interest Form 15H TDS Waiver Engine</Text>
      <Text style={styles.description}>
        Prevents 10% Section 194A TDS on quarterly SCSS payouts. Form 15H is valid if estimated tax
        is NIL after Chapter VI-A deductions and Section 87A rebate (interest can exceed basic exemption).
      </Text>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Senior Age (Years)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={ageInput}
            onChangeText={setAgeInput}
            placeholder="65"
            placeholderTextColor="#64748b"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={styles.label}>SCSS Annual Interest (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={scssInterestInput}
            onChangeText={setScssInterestInput}
            placeholder="246000"
            placeholderTextColor="#64748b"
          />
        </View>
      </View>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Other Taxable Income (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={otherIncomeInput}
            onChangeText={setOtherIncomeInput}
            placeholder="150000"
            placeholderTextColor="#64748b"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Deductions (80TTB/80C) (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={deductionsInput}
            onChangeText={setDeductionsInput}
            placeholder="50000"
            placeholderTextColor="#64748b"
          />
        </View>
      </View>

      <View style={styles.regimeSelector}>
        <TouchableOpacity
          style={[styles.regimeBtn, regime === "OLD_REGIME" && styles.regimeBtnActive]}
          onPress={() => setRegime("OLD_REGIME")}
        >
          <Text
            style={[styles.regimeBtnText, regime === "OLD_REGIME" && styles.regimeBtnTextActive]}
          >
            Old Regime (80TTB ₹50k)
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.regimeBtn, regime === "NEW_REGIME" && styles.regimeBtnActive]}
          onPress={() => setRegime("NEW_REGIME")}
        >
          <Text
            style={[styles.regimeBtnText, regime === "NEW_REGIME" && styles.regimeBtnTextActive]}
          >
            New Regime (87A up to ₹7L)
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.toggleRow}>
        <Text style={styles.toggleLabel}>Resident in India:</Text>
        <Switch
          value={isResident}
          onValueChange={setIsResident}
          thumbColor={isResident ? "#34d399" : "#ef4444"}
        />
      </View>

      <View style={styles.toggleRow}>
        <Text style={styles.toggleLabel}>Valid PAN Quoted:</Text>
        <Switch
          value={hasValidPan}
          onValueChange={setHasValidPan}
          thumbColor={hasValidPan ? "#38bdf8" : "#ef4444"}
        />
      </View>

      <View style={styles.resultBox}>
        <View style={styles.resHeaderRow}>
          <Text style={styles.resHeaderTitle}>Form 15H Validity:</Text>
          <Text
            style={[
              styles.rateBadge,
              result.isTdsWaiverApproved ? styles.badgeExempt : styles.badgeDeduct,
            ]}
          >
            {result.isTdsWaiverApproved ? "FORM 15H APPROVED (0% TDS)" : "REJECTED (10% TDS)"}
          </Text>
        </View>

        <View style={styles.statRow}>
          <Text style={styles.statLabel}>Net Taxable Income:</Text>
          <Text style={styles.valWhite}>₹{result.netTaxableIncome.toLocaleString("en-IN")}</Text>
        </View>

        <View style={styles.statRow}>
          <Text style={styles.statLabel}>Net Final Tax Liability:</Text>
          <Text style={result.netFinalTaxLiability === 0 ? styles.valGreen : styles.valRed}>
            ₹{result.netFinalTaxLiability.toLocaleString("en-IN")}
          </Text>
        </View>

        <View style={[styles.statRow, styles.divider]}>
          <Text style={styles.statLabel}>10% TDS Cash Flow Saved:</Text>
          <Text style={styles.valGreen}>₹{result.tdsSavedAmount.toLocaleString("en-IN")}</Text>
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
        <View style={styles.complianceBox}>
          {result.complianceNotes.map((note, idx) => (
            <Text key={idx} style={styles.complianceText}>
              ✓ {note}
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
  regimeSelector: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 8,
  },
  regimeBtn: {
    flex: 1,
    backgroundColor: "#1e293b",
    paddingVertical: 6,
    borderRadius: 8,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#334155",
  },
  regimeBtnActive: {
    backgroundColor: "#059669",
    borderColor: "#34d399",
  },
  regimeBtnText: {
    fontSize: 11,
    color: "#94a3b8",
    fontWeight: "600",
  },
  regimeBtnTextActive: {
    color: "#ffffff",
    fontWeight: "700",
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
  badgeExempt: {
    backgroundColor: "#065f46",
    color: "#6ee7b7",
  },
  badgeDeduct: {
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
  valWhite: {
    fontSize: 13,
    color: "#f8fafc",
    fontWeight: "700",
  },
  valGreen: {
    fontSize: 13,
    color: "#4ade80",
    fontWeight: "700",
  },
  valRed: {
    fontSize: 13,
    color: "#f87171",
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
  complianceBox: {
    backgroundColor: "#064e3b",
    borderRadius: 8,
    padding: 8,
  },
  complianceText: {
    color: "#a7f3d0",
    fontSize: 11,
    lineHeight: 15,
    marginVertical: 1,
  },
});

