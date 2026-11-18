import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, Switch } from "react-native";
import { calculateSection194pStatus } from "@/lib/section194pSuperSeniorItrExemptionRules";

export function Section194pSuperSeniorCard() {
  const [ageInput, setAgeInput] = useState<string>("78");
  const [pensionInput, setPensionInput] = useState<string>("720000");
  const [interestInput, setInterestInput] = useState<string>("180000");
  const [deductionsInput, setDeductionsInput] = useState<string>("50000");
  const [isResident, setIsResident] = useState<boolean>(true);
  const [hasForm12Bba, setHasForm12Bba] = useState<boolean>(true);
  const [hasOtherIncome, setHasOtherIncome] = useState<boolean>(false);

  const ageYears = parseInt(ageInput, 10) || 78;
  const pensionAmount = parseFloat(pensionInput) || 0;
  const interestIncomeFromSameBank = parseFloat(interestInput) || 0;
  const chapter6aDeductionsClaimed = parseFloat(deductionsInput) || 0;

  const result = calculateSection194pStatus({
    ageYears,
    isResident,
    hasPensionIncome: pensionAmount > 0,
    pensionAmount,
    interestIncomeFromSameBank,
    hasOtherIncomeHeads: hasOtherIncome,
    hasSubmittedForm12Bba: hasForm12Bba,
    chapter6aDeductionsClaimed,
  });

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 340 • SEC 194-P</Text>
        </View>
        <Text style={styles.headerSubtitle}>Super Senior ITR Immunity</Text>
      </View>

      <Text style={styles.title}>Super Senior Citizen (Age 75+) ITR Filing Exemption</Text>
      <Text style={styles.description}>
        Complete statutory exemption from filing ITR under Section 139 for super senior citizens (age 75+) having only pension
        and interest income in the same specified bank, upon submission of Form 12BBA.
      </Text>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Senior Age (Years &gt;= 75)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={ageInput}
            onChangeText={setAgeInput}
            placeholder="78"
            placeholderTextColor="#71717A"
          />
        </View>

        <View style={styles.inputCol}>
          <Text style={styles.label}>Annual Pension (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={pensionInput}
            onChangeText={setPensionInput}
            placeholder="720000"
            placeholderTextColor="#71717A"
          />
        </View>
      </View>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Same-Bank Interest (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={interestInput}
            onChangeText={setInterestInput}
            placeholder="180000"
            placeholderTextColor="#71717A"
          />
        </View>

        <View style={styles.inputCol}>
          <Text style={styles.label}>Chapter VI-A Deductions (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={deductionsInput}
            onChangeText={setDeductionsInput}
            placeholder="50000"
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
          <Text style={styles.toggleLabel}>Submitted Form 12BBA</Text>
          <Switch
            value={hasForm12Bba}
            onValueChange={setHasForm12Bba}
            trackColor={{ false: "#27272A", true: "#059669" }}
            thumbColor={hasForm12Bba ? "#34D399" : "#A1A1AA"}
          />
        </View>
      </View>

      <View style={styles.singleToggleRow}>
        <Text style={styles.toggleLabel}>Has Other Income (Rental / Other Banks / Capital Gains)</Text>
        <Switch
          value={hasOtherIncome}
          onValueChange={setHasOtherIncome}
          trackColor={{ false: "#27272A", true: "#EF4444" }}
          thumbColor={hasOtherIncome ? "#F87171" : "#A1A1AA"}
        />
      </View>

      <View style={styles.kpiContainer}>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>ITR Filing Status</Text>
          <Text style={result.isExemptFromFilingItr ? styles.kpiValueGreen : styles.kpiValueRed}>
            {result.isExemptFromFilingItr ? "100% EXEMPT" : "MANDATORY ITR"}
          </Text>
          <Text style={styles.kpiSub}>Under Section 139 Proviso</Text>
        </View>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>Bank TDS Withholding</Text>
          <Text style={styles.kpiValue}>₹{result.tdsDeductibleByBank.toLocaleString("en-IN")}</Text>
          <Text style={styles.kpiSub}>Tax Settled by Bank</Text>
        </View>
      </View>

      <View style={styles.kpiContainer}>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>Standard Deduction</Text>
          <Text style={styles.kpiValue}>₹{result.standardDeductionPension.toLocaleString("en-IN")}</Text>
          <Text style={styles.kpiSub}>Applied by Specified Bank</Text>
        </View>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>Net Taxable Income</Text>
          <Text style={styles.kpiValue}>₹{result.netTaxableIncomeComputedByBank.toLocaleString("en-IN")}</Text>
          <Text style={styles.kpiSub}>After Standard & VI-A Deductions</Text>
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
    backgroundColor: "rgba(168, 85, 247, 0.15)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(168, 85, 247, 0.3)",
  },
  tagText: {
    color: "#C084FC",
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
