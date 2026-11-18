import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, Switch, TouchableOpacity } from "react-native";
import { calculateSection80uDeduction } from "@/lib/section80uDisabilityRules";

export function Section80uDisabilityCard() {
  const [gtiInput, setGtiInput] = useState<string>("1200000"); // 12 Lakhs
  const [disabilityPctInput, setDisabilityPctInput] = useState<string>("60");
  const [taxRateInput, setTaxRateInput] = useState<string>("30");
  const [isResident, setIsResident] = useState<boolean>(true);
  const [hasForm10Ia, setHasForm10Ia] = useState<boolean>(true);
  const [isDependentClaimed80Dd, setIsDependentClaimed80Dd] = useState<boolean>(false);

  const grossTotalIncome = parseFloat(gtiInput) || 0;
  const disabilityPercentage = parseFloat(disabilityPctInput) || 0;
  const marginalTaxBracketPercent = parseFloat(taxRateInput) || 30;

  const result = calculateSection80uDeduction({
    isResident,
    disabilityPercentage,
    hasValidMedicalCertificateForm10Ia: hasForm10Ia,
    grossTotalIncome,
    isDependentClaimingSection80DdForSamePerson: isDependentClaimed80Dd,
    marginalTaxBracketPercent,
  });

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 352 • SEC 80U</Text>
        </View>
        <Text style={styles.headerSubtitle}>₹75k / ₹1.25L Flat Deduction</Text>
      </View>

      <Text style={styles.title}>Sec 80U Resident Individual with Disability Shield</Text>
      <Text style={styles.description}>
        Statutory flat deduction of ₹75,000 (standard disability 40-79%) or ₹1,25,000 (severe disability 80%+) for resident individuals
        certified in Form 10-IA. Anti-double-claim guard prevents conflict with Section 80DD.
      </Text>

      {/* Preset Severity Quick Selectors */}
      <View style={styles.tabRow}>
        <TouchableOpacity
          style={[styles.tabBtn, disabilityPercentage === 50 && styles.tabBtnActive]}
          onPress={() => setDisabilityPctInput("50")}
        >
          <Text style={[styles.tabText, disabilityPercentage === 50 && styles.tabTextActive]}>
            Standard 50% (₹75k)
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabBtn, disabilityPercentage === 85 && styles.tabBtnActive]}
          onPress={() => setDisabilityPctInput("85")}
        >
          <Text style={[styles.tabText, disabilityPercentage === 85 && styles.tabTextActive]}>
            Severe 85% (₹1.25L)
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Disability Percentage (%)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={disabilityPctInput}
            onChangeText={setDisabilityPctInput}
            placeholder="60"
            placeholderTextColor="#71717A"
          />
        </View>

        <View style={styles.inputCol}>
          <Text style={styles.label}>Gross Total Income (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={gtiInput}
            onChangeText={setGtiInput}
            placeholder="1200000"
            placeholderTextColor="#71717A"
          />
        </View>
      </View>

      <View style={styles.toggleRow}>
        <View style={styles.toggleItem}>
          <Text style={styles.toggleLabel}>Resident Individual</Text>
          <Switch
            value={isResident}
            onValueChange={setIsResident}
            trackColor={{ false: "#27272A", true: "#059669" }}
            thumbColor={isResident ? "#34D399" : "#A1A1AA"}
          />
        </View>

        <View style={styles.toggleItem}>
          <Text style={styles.toggleLabel}>Form 10-IA Certificate</Text>
          <Switch
            value={hasForm10Ia}
            onValueChange={setHasForm10Ia}
            trackColor={{ false: "#27272A", true: "#059669" }}
            thumbColor={hasForm10Ia ? "#34D399" : "#A1A1AA"}
          />
        </View>
      </View>

      <View style={styles.singleToggleRow}>
        <Text style={styles.toggleLabel}>Conflict: Parent/Guardian Already Claimed 80DD</Text>
        <Switch
          value={isDependentClaimed80Dd}
          onValueChange={setIsDependentClaimed80Dd}
          trackColor={{ false: "#27272A", true: "#EF4444" }}
          thumbColor={isDependentClaimed80Dd ? "#F87171" : "#A1A1AA"}
        />
      </View>

      <View style={styles.kpiContainer}>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>Statutory Deduction</Text>
          <Text style={result.effectiveDeductionAllowed > 0 ? styles.kpiValueGreen : styles.kpiValueRed}>
            ₹{result.effectiveDeductionAllowed.toLocaleString("en-IN")}
          </Text>
          <Text style={styles.kpiSub}>
            {result.disabilityCategory === "SEVERE_DISABILITY_80_PERCENT_PLUS"
              ? "Severe Disability (₹1.25L)"
              : result.disabilityCategory === "NORMAL_DISABILITY_40_TO_79_PERCENT"
              ? "Standard Disability (₹75k)"
              : "Ineligible"}
          </Text>
        </View>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>Annual Tax Saved</Text>
          <Text style={styles.kpiValueGreen}>₹{result.annualTaxSaved.toLocaleString("en-IN")}</Text>
          <Text style={styles.kpiSub}>At {(marginalTaxBracketPercent).toFixed(0)}% Tax Bracket</Text>
        </View>
      </View>

      {result.disqualificationReason ? (
        <View style={styles.alertBox}>
          <Text style={styles.alertText}>{result.disqualificationReason}</Text>
        </View>
      ) : null}

      <View style={styles.notesSection}>
        {result.notes.map((note: string, index: number) => (
          <Text key={index} style={styles.noteLine}>
            • {note}
          </Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#18181B",
    borderRadius: 16,
    padding: 20,
    marginVertical: 12,
    borderWidth: 1,
    borderColor: "#27272A",
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  tag: {
    backgroundColor: "rgba(16, 185, 129, 0.15)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(16, 185, 129, 0.3)",
  },
  tagText: {
    color: "#10B981",
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  headerSubtitle: {
    color: "#A1A1AA",
    fontSize: 12,
    fontWeight: "500",
  },
  title: {
    color: "#FAFAFA",
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 6,
  },
  description: {
    color: "#A1A1AA",
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 16,
  },
  tabRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 12,
  },
  tabBtn: {
    flex: 1,
    backgroundColor: "#27272A",
    borderRadius: 8,
    paddingVertical: 8,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#3F3F46",
  },
  tabBtnActive: {
    backgroundColor: "rgba(16, 185, 129, 0.15)",
    borderColor: "#10B981",
  },
  tabText: {
    color: "#A1A1AA",
    fontSize: 11,
    fontWeight: "600",
    textAlign: "center",
  },
  tabTextActive: {
    color: "#10B981",
    fontWeight: "700",
  },
  inputsGrid: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 12,
  },
  inputCol: {
    flex: 1,
  },
  label: {
    color: "#D4D4D8",
    fontSize: 12,
    fontWeight: "600",
    marginBottom: 6,
  },
  input: {
    backgroundColor: "#27272A",
    borderRadius: 8,
    color: "#FAFAFA",
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 14,
    borderWidth: 1,
    borderColor: "#3F3F46",
  },
  toggleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    backgroundColor: "#27272A",
    borderRadius: 10,
    padding: 12,
    marginVertical: 6,
  },
  singleToggleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#27272A",
    borderRadius: 10,
    padding: 12,
    marginVertical: 6,
  },
  toggleItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  toggleLabel: {
    color: "#E4E4E7",
    fontSize: 13,
    fontWeight: "500",
  },
  kpiContainer: {
    flexDirection: "row",
    gap: 12,
    marginVertical: 6,
  },
  kpiBox: {
    flex: 1,
    backgroundColor: "#27272A",
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: "#3F3F46",
  },
  kpiLabel: {
    color: "#A1A1AA",
    fontSize: 11,
    fontWeight: "600",
    textTransform: "uppercase",
    marginBottom: 4,
  },
  kpiValue: {
    color: "#FAFAFA",
    fontSize: 17,
    fontWeight: "700",
    marginBottom: 2,
  },
  kpiValueGreen: {
    color: "#34D399",
    fontSize: 17,
    fontWeight: "700",
    marginBottom: 2,
  },
  kpiValueRed: {
    color: "#F87171",
    fontSize: 17,
    fontWeight: "700",
    marginBottom: 2,
  },
  kpiSub: {
    color: "#71717A",
    fontSize: 11,
  },
  alertBox: {
    backgroundColor: "rgba(239, 68, 68, 0.15)",
    borderWidth: 1,
    borderColor: "rgba(239, 68, 68, 0.3)",
    padding: 10,
    borderRadius: 8,
    marginVertical: 8,
  },
  alertText: {
    color: "#F87171",
    fontSize: 12,
    lineHeight: 16,
  },
  notesSection: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: "#27272A",
  },
  noteLine: {
    color: "#9CA3AF",
    fontSize: 11,
    lineHeight: 16,
    marginVertical: 2,
  },
});
