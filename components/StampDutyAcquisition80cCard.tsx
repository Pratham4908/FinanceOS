import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, Switch } from "react-native";
import { calculateStampDutySection80c } from "@/lib/stampDutyRegistration80cRules";

export function StampDutyAcquisition80cCard() {
  const [stampDutyInput, setStampDutyInput] = useState<string>("450000"); // 4.5 Lakhs
  const [registrationInput, setRegistrationInput] = useState<string>("50000"); // 50k
  const [other80cInput, setOther80cInput] = useState<string>("50000"); // 50k headroom
  const [ownershipShareInput, setOwnershipShareInput] = useState<string>("100");
  const [yearsPossessionInput, setYearsPossessionInput] = useState<string>("1");
  const [isResidential, setIsResidential] = useState<boolean>(true);
  const [isSoldWithin5Yrs, setIsSoldWithin5Yrs] = useState<boolean>(false);

  const stampDutyAmountPaid = parseFloat(stampDutyInput) || 0;
  const registrationFeesPaid = parseFloat(registrationInput) || 0;
  const existingOther80cInvestments = parseFloat(other80cInput) || 0;
  const ownershipSharePercentage = parseFloat(ownershipShareInput) || 100;
  const yearsElapsedSincePossession = parseInt(yearsPossessionInput, 10) || 1;

  const result = calculateStampDutySection80c({
    isResidentialHouseProperty: isResidential,
    stampDutyAmountPaid,
    registrationFeesPaid,
    otherTransferTaxesPaid: 0,
    existingOther80cInvestments,
    ownershipSharePercentage,
    yearsElapsedSincePossession,
    isPropertySoldOrTransferredWithin5Years: isSoldWithin5Yrs,
    marginalTaxBracketPercent: 30,
  });

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 356 • SEC 80C</Text>
        </View>
        <Text style={styles.headerSubtitle}>Stamp Duty &amp; Registration</Text>
      </View>

      <Text style={styles.title}>Sec 80C Home Acquisition Stamp Duty &amp; 5-Yr Lock-in</Text>
      <Text style={styles.description}>
        Deduction for stamp duty and registration fees incurred in acquiring a residential home under Section 80C(2)(xviii).
        Features 5-year lock-in against transfer and Section 80C(5) clawback sentinel.
      </Text>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Stamp Duty Paid (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={stampDutyInput}
            onChangeText={setStampDutyInput}
            placeholder="450000"
            placeholderTextColor="#71717A"
          />
        </View>

        <View style={styles.inputCol}>
          <Text style={styles.label}>Registration Fee (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={registrationInput}
            onChangeText={setRegistrationInput}
            placeholder="50000"
            placeholderTextColor="#71717A"
          />
        </View>
      </View>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Other 80C Claimed (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={other80cInput}
            onChangeText={setOther80cInput}
            placeholder="50000"
            placeholderTextColor="#71717A"
          />
        </View>

        <View style={styles.inputCol}>
          <Text style={styles.label}>Ownership Share (%)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={ownershipShareInput}
            onChangeText={setOwnershipShareInput}
            placeholder="100"
            placeholderTextColor="#71717A"
          />
        </View>
      </View>

      <View style={styles.toggleRow}>
        <View style={styles.toggleItem}>
          <Text style={styles.toggleLabel}>Residential Property</Text>
          <Switch
            value={isResidential}
            onValueChange={setIsResidential}
            trackColor={{ false: "#27272A", true: "#059669" }}
            thumbColor={isResidential ? "#34D399" : "#A1A1AA"}
          />
        </View>

        <View style={styles.toggleItem}>
          <Text style={styles.toggleLabel}>Sold &lt; 5 Yrs of Possession</Text>
          <Switch
            value={isSoldWithin5Yrs}
            onValueChange={setIsSoldWithin5Yrs}
            trackColor={{ false: "#27272A", true: "#EF4444" }}
            thumbColor={isSoldWithin5Yrs ? "#F87171" : "#A1A1AA"}
          />
        </View>
      </View>

      <View style={styles.kpiContainer}>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>Approved 80C Deduction</Text>
          <Text style={styles.kpiValueGreen}>₹{result.approvedSection80cDeduction.toLocaleString("en-IN")}</Text>
          <Text style={styles.kpiSub}>Headroom: ₹{result.available80cHeadroom.toLocaleString("en-IN")}</Text>
        </View>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>Tax Saved (30%)</Text>
          <Text style={styles.kpiValueGreen}>₹{result.immediateTaxSaved.toLocaleString("en-IN")}</Text>
          <Text style={styles.kpiSub}>Immediate Tax Relief</Text>
        </View>
      </View>

      <View style={styles.kpiContainer}>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>Total Charges Incurred</Text>
          <Text style={styles.kpiValue}>₹{result.totalAcquisitionChargesPaid.toLocaleString("en-IN")}</Text>
          <Text style={styles.kpiSub}>Share: ₹{result.coOwnerProportionalCharges.toLocaleString("en-IN")}</Text>
        </View>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>5-Yr Lock-in Clawback</Text>
          <Text style={result.isClawbackTriggered ? styles.kpiValueRed : styles.kpiValueGreen}>
            {result.isClawbackTriggered ? "CLAWBACK REVOKED" : "LOCKED & COMPLIANT"}
          </Text>
          <Text style={styles.kpiSub}>
            {result.isClawbackTriggered
              ? `Deemed Taxable: ₹${result.deemedIncomeInYearOfBreach.toLocaleString("en-IN")}`
              : "5-Year Period Intact"}
          </Text>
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
