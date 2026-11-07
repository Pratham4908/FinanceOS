import React, { useState } from "react";
import { View, Text, StyleSheet, Switch, TouchableOpacity } from "react-native";
import {
  evaluateDisabilityDeduction,
  DisabilityClaimType,
  DisabilitySeverity,
  SEC_80_FLAT_DISABILITY_DEDUCTION,
  SEC_80_FLAT_SEVERE_DISABILITY_DEDUCTION,
} from "@/lib/section80u80ddDisabilityDeductionRules";

export function Section80u80ddDisabilityCard() {
  const [claimType, setClaimType] = useState<DisabilityClaimType>("SECTION_80U_SELF");
  const [severity, setSeverity] = useState<DisabilitySeverity>("SEVERE_DISABILITY_80_PLUS");
  const [hasForm10IA, setHasForm10IA] = useState<boolean>(true);
  const [isDependentClaiming80U, setIsDependentClaiming80U] = useState<boolean>(false);
  const [isResident, setIsResident] = useState<boolean>(true);

  const result = evaluateDisabilityDeduction({
    claimType,
    severity,
    hasValidForm10IA: hasForm10IA,
    isDependentAlsoClaiming80UForSelf: isDependentClaiming80U,
    isResidentAssessee: isResident,
  });

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 292 • SEC 80U & 80DD</Text>
        </View>
        <Text style={styles.headerSubtitle}>₹75k / ₹1.25L Flat Deduction</Text>
      </View>

      <Text style={styles.title}>Disability Tax Deduction & Form 10-IA Validator</Text>
      <Text style={styles.description}>
        Flat statutory deduction under Chapter VI-A for self (Sec 80U) or dependent family members (Sec 80DD)
        with anti-double dipping validation and Form 10-IA certificate compliance.
      </Text>

      <View style={styles.tabRow}>
        <TouchableOpacity
          style={[styles.tabBtn, claimType === "SECTION_80U_SELF" && styles.tabBtnActive]}
          onPress={() => setClaimType("SECTION_80U_SELF")}
        >
          <Text
            style={[styles.tabBtnText, claimType === "SECTION_80U_SELF" && styles.tabBtnTextActive]}
          >
            Sec 80U (Self)
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabBtn, claimType === "SECTION_80DD_DEPENDENT" && styles.tabBtnActive]}
          onPress={() => setClaimType("SECTION_80DD_DEPENDENT")}
        >
          <Text
            style={[
              styles.tabBtnText,
              claimType === "SECTION_80DD_DEPENDENT" && styles.tabBtnTextActive,
            ]}
          >
            Sec 80DD (Dependent)
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.severityRow}>
        <Text style={styles.label}>Severity Bracket: </Text>
        <View style={styles.sevChips}>
          <TouchableOpacity
            style={[
              styles.sevChip,
              severity === "DISABILITY_40_TO_79" && styles.sevChipActive,
            ]}
            onPress={() => setSeverity("DISABILITY_40_TO_79")}
          >
            <Text
              style={[
                styles.sevChipText,
                severity === "DISABILITY_40_TO_79" && styles.sevChipTextActive,
              ]}
            >
              40% - 79% (₹75k)
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.sevChip,
              severity === "SEVERE_DISABILITY_80_PLUS" && styles.sevChipActive,
            ]}
            onPress={() => setSeverity("SEVERE_DISABILITY_80_PLUS")}
          >
            <Text
              style={[
                styles.sevChipText,
                severity === "SEVERE_DISABILITY_80_PLUS" && styles.sevChipTextActive,
              ]}
            >
              80%+ Severe (₹1.25L)
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.toggleRow}>
        <Text style={styles.toggleLabel}>Form 10-IA Medical Certificate Valid:</Text>
        <Switch
          value={hasForm10IA}
          onValueChange={setHasForm10IA}
          thumbColor={hasForm10IA ? "#34d399" : "#ef4444"}
        />
      </View>

      {claimType === "SECTION_80DD_DEPENDENT" && (
        <View style={styles.toggleRow}>
          <Text style={styles.toggleLabel}>Dependent Also Filing Sec 80U for Self:</Text>
          <Switch
            value={isDependentClaiming80U}
            onValueChange={setIsDependentClaiming80U}
            thumbColor={isDependentClaiming80U ? "#ef4444" : "#94a3b8"}
          />
        </View>
      )}

      <View style={styles.resultBox}>
        <View style={styles.resHeader}>
          <Text style={styles.resLabel}>DEDUCTION ALLOWED</Text>
          <Text
            style={[
              styles.statusPill,
              result.isDeductionAllowed ? styles.pillAllowed : styles.pillDenied,
            ]}
          >
            {result.isDeductionAllowed ? "ELIGIBLE" : "DISQUALIFIED"}
          </Text>
        </View>

        <Text style={result.isDeductionAllowed ? styles.amountGreen : styles.amountRed}>
          ₹{result.statutoryDeductionAmount.toLocaleString("en-IN")}
        </Text>
        <Text style={styles.amountSub}>
          {result.isDeductionAllowed
            ? "100% Flat Statutory Deduction in Old Tax Regime"
            : result.disqualificationReason}
        </Text>
      </View>

      <View style={styles.notesBox}>
        {result.statutoryNotes.map((note, idx) => (
          <Text key={idx} style={styles.noteText}>
            • {note}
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
    backgroundColor: "#1e3a8a",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  tagText: {
    color: "#60a5fa",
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
  tabRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 10,
  },
  tabBtn: {
    flex: 1,
    backgroundColor: "#1e293b",
    paddingVertical: 7,
    borderRadius: 8,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#334155",
  },
  tabBtnActive: {
    backgroundColor: "#2563eb",
    borderColor: "#60a5fa",
  },
  tabBtnText: {
    fontSize: 12,
    color: "#94a3b8",
    fontWeight: "600",
  },
  tabBtnTextActive: {
    color: "#ffffff",
    fontWeight: "700",
  },
  severityRow: {
    marginBottom: 10,
  },
  label: {
    fontSize: 11,
    color: "#94a3b8",
    marginBottom: 4,
    fontWeight: "600",
  },
  sevChips: {
    flexDirection: "row",
    gap: 8,
  },
  sevChip: {
    flex: 1,
    backgroundColor: "#1e293b",
    paddingVertical: 6,
    borderRadius: 6,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#334155",
  },
  sevChipActive: {
    backgroundColor: "#0284c7",
    borderColor: "#38bdf8",
  },
  sevChipText: {
    fontSize: 11,
    color: "#94a3b8",
    fontWeight: "600",
  },
  sevChipTextActive: {
    color: "#ffffff",
    fontWeight: "700",
  },
  toggleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginVertical: 4,
  },
  toggleLabel: {
    fontSize: 12,
    color: "#cbd5e1",
    flex: 1,
    paddingRight: 8,
  },
  resultBox: {
    backgroundColor: "#1e293b",
    borderRadius: 10,
    padding: 12,
    marginTop: 8,
    marginBottom: 8,
    alignItems: "center",
  },
  resHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    width: "100%",
    alignItems: "center",
    marginBottom: 4,
  },
  resLabel: {
    fontSize: 10,
    color: "#94a3b8",
    fontWeight: "700",
    letterSpacing: 0.6,
  },
  statusPill: {
    fontSize: 10,
    fontWeight: "800",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  pillAllowed: {
    backgroundColor: "#065f46",
    color: "#6ee7b7",
  },
  pillDenied: {
    backgroundColor: "#7f1d1d",
    color: "#fca5a5",
  },
  amountGreen: {
    fontSize: 24,
    color: "#4ade80",
    fontWeight: "800",
    marginVertical: 2,
  },
  amountRed: {
    fontSize: 24,
    color: "#f87171",
    fontWeight: "800",
    marginVertical: 2,
  },
  amountSub: {
    fontSize: 11,
    color: "#cbd5e1",
    textAlign: "center",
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

