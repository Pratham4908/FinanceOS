import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, Switch } from "react-native";
import { calculateReverseMortgageTaxStatus } from "@/lib/reverseMortgageSection10_43Rules";

export function ReverseMortgageSection10_43Card() {
  const [borrowerAgeInput, setBorrowerAgeInput] = useState<string>("68");
  const [spouseAgeInput, setSpouseAgeInput] = useState<string>("64");
  const [propertyFmvInput, setPropertyFmvInput] = useState<string>("15000000");
  const [monthlyPayoutInput, setMonthlyPayoutInput] = useState<string>("50000");
  const [tenureYearsInput, setTenureYearsInput] = useState<string>("15");
  const [lumpSumAdvanceInput, setLumpSumAdvanceInput] = useState<string>("500000");
  const [isSelfOccupied, setIsSelfOccupied] = useState<boolean>(true);

  const borrowerAge = parseInt(borrowerAgeInput, 10) || 68;
  const spouseAge = spouseAgeInput ? parseInt(spouseAgeInput, 10) : undefined;
  const propertyFairMarketValue = parseFloat(propertyFmvInput) || 0;
  const monthlyDisbursementAmount = parseFloat(monthlyPayoutInput) || 0;
  const tenureYears = parseInt(tenureYearsInput, 10) || 15;
  const lumpSumMedicalAdvanceTaken = parseFloat(lumpSumAdvanceInput) || 0;

  const result = calculateReverseMortgageTaxStatus({
    borrowerAge,
    spouseAge,
    isResidentialSelfOccupiedProperty: isSelfOccupied,
    propertyFairMarketValue,
    monthlyDisbursementAmount,
    tenureYears,
    lumpSumMedicalAdvanceTaken,
  });

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 339 • SEC 10(43)</Text>
        </View>
        <Text style={styles.headerSubtitle}>Reverse Mortgage Scheme</Text>
      </View>

      <Text style={styles.title}>Senior Citizen Reverse Mortgage Exemption</Text>
      <Text style={styles.description}>
        100% tax exemption under Section 10(43) for periodic loan disbursements and lump sum medical advances received by senior
        citizens against mortgaged residential homes. Zero capital gains on mortgage under Section 47(xvi).
      </Text>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Borrower Age (Years)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={borrowerAgeInput}
            onChangeText={setBorrowerAgeInput}
            placeholder="68"
            placeholderTextColor="#71717A"
          />
        </View>

        <View style={styles.inputCol}>
          <Text style={styles.label}>Spouse Age (if Joint)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={spouseAgeInput}
            onChangeText={setSpouseAgeInput}
            placeholder="64"
            placeholderTextColor="#71717A"
          />
        </View>
      </View>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Monthly Payout (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={monthlyPayoutInput}
            onChangeText={setMonthlyPayoutInput}
            placeholder="50000"
            placeholderTextColor="#71717A"
          />
        </View>

        <View style={styles.inputCol}>
          <Text style={styles.label}>Tenure (Years)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={tenureYearsInput}
            onChangeText={setTenureYearsInput}
            placeholder="15"
            placeholderTextColor="#71717A"
          />
        </View>
      </View>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Home FMV (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={propertyFmvInput}
            onChangeText={setPropertyFmvInput}
            placeholder="15000000"
            placeholderTextColor="#71717A"
          />
        </View>

        <View style={styles.inputCol}>
          <Text style={styles.label}>Lump Sum Medical (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={lumpSumAdvanceInput}
            onChangeText={setLumpSumAdvanceInput}
            placeholder="500000"
            placeholderTextColor="#71717A"
          />
        </View>
      </View>

      <View style={styles.toggleRow}>
        <View style={styles.toggleItem}>
          <Text style={styles.toggleLabel}>Self-Occupied Residential Property</Text>
          <Switch
            value={isSelfOccupied}
            onValueChange={setIsSelfOccupied}
            trackColor={{ false: "#27272A", true: "#059669" }}
            thumbColor={isSelfOccupied ? "#34D399" : "#A1A1AA"}
          />
        </View>
      </View>

      <View style={styles.kpiContainer}>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>Annual Tax-Free Inflow</Text>
          <Text style={styles.kpiValueGreen}>₹{result.annualTaxFreeCashflow.toLocaleString("en-IN")}</Text>
          <Text style={styles.kpiSub}>100% Tax-Free Sec 10(43)</Text>
        </View>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>Taxable Income</Text>
          <Text style={styles.kpiValue}>₹{result.taxableIncomeAmount.toLocaleString("en-IN")}</Text>
          <Text style={styles.kpiSub}>Treated as Loan Receipt</Text>
        </View>
      </View>

      <View style={styles.kpiContainer}>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>Lifetime Cashflow</Text>
          <Text style={styles.kpiValue}>₹{result.lifetimeDisbursementProjected.toLocaleString("en-IN")}</Text>
          <Text style={styles.kpiSub}>Over {tenureYears} Years</Text>
        </View>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>Lifetime Capital Gains</Text>
          <Text style={styles.kpiValueGreen}>₹0 (Exempt 47(xvi))</Text>
          <Text style={styles.kpiSub}>No Transfer during Lifetime</Text>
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
    backgroundColor: "rgba(59, 130, 246, 0.15)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(59, 130, 246, 0.3)",
  },
  tagText: {
    color: "#60A5FA",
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
    backgroundColor: "#27272A",
    borderRadius: 10,
    padding: 12,
    marginVertical: 12,
  },
  toggleItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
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
