import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, Switch, TouchableOpacity } from "react-native";
import {
  evaluateSection80eeaDeduction,
  SEC_80EEA_MAX_PROPERTY_SDV,
  SEC_80EEA_MAX_DEDUCTION,
  SEC_24B_MAX_SELF_OCCUPIED,
  COMBINED_MAX_INTEREST_SHELTER,
} from "@/lib/section80eeaAffordableHousingRules";

export function Section80eeaAffordableHousingCard() {
  const [sanctionDateInput, setSanctionDateInput] = useState<string>("2020-08-15");
  const [propertySdvInput, setPropertySdvInput] = useState<string>("4200000");
  const [interestPaidInput, setInterestPaidInput] = useState<string>("350000");
  const [ownedOtherHouse, setOwnedOtherHouse] = useState<boolean>(false);
  const [claiming80EE, setClaiming80EE] = useState<boolean>(false);

  const sdv = parseFloat(propertySdvInput) || 0;
  const interest = parseFloat(interestPaidInput) || 0;

  const result = evaluateSection80eeaDeduction({
    loanSanctionDateIso: sanctionDateInput,
    stampDutyValueOfProperty: sdv,
    ownedAnyHouseOnSanctionDate: ownedOtherHouse,
    totalAnnualHomeLoanInterestPaid: interest,
    claimingSection80EE: claiming80EE,
    section24bInterestClaimed: 200000,
  });

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 296 • SEC 80EEA</Text>
        </View>
        <Text style={styles.headerSubtitle}>₹3.5L Combined Interest Cap</Text>
      </View>

      <Text style={styles.title}>Affordable Housing Interest Extra ₹1.5L</Text>
      <Text style={styles.description}>
        Exclusive additional deduction of up to ₹1,50,000 under Section 80EEA over and above Section 24(b)
        (₹2,00,000) for first-time home buyers with property SDV ≤ ₹45 Lakhs.
      </Text>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Property SDV (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={propertySdvInput}
            onChangeText={setPropertySdvInput}
            placeholder="4200000"
            placeholderTextColor="#64748b"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Total Interest Paid (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={interestPaidInput}
            onChangeText={setInterestPaidInput}
            placeholder="350000"
            placeholderTextColor="#64748b"
          />
        </View>
      </View>

      <View style={styles.inputRow}>
        <Text style={styles.label}>Loan Sanction Date: </Text>
        <TextInput
          style={[styles.input, styles.dateInput]}
          value={sanctionDateInput}
          onChangeText={setSanctionDateInput}
          placeholder="YYYY-MM-DD"
          placeholderTextColor="#64748b"
        />
        <Text style={styles.dateHint}>(Apr 2019 - Mar 2022)</Text>
      </View>

      <View style={styles.toggleRow}>
        <Text style={styles.toggleLabel}>Owned another house on sanction date:</Text>
        <Switch
          value={ownedOtherHouse}
          onValueChange={setOwnedOtherHouse}
          thumbColor={ownedOtherHouse ? "#ef4444" : "#94a3b8"}
        />
      </View>

      <View style={styles.toggleRow}>
        <Text style={styles.toggleLabel}>Claiming Section 80EE (Conflict):</Text>
        <Switch
          value={claiming80EE}
          onValueChange={setClaiming80EE}
          thumbColor={claiming80EE ? "#ef4444" : "#94a3b8"}
        />
      </View>

      <View style={styles.resultBox}>
        <View style={styles.resRow}>
          <Text style={styles.resLabel}>Section 24(b) Claimed:</Text>
          <Text style={styles.valBlue}>₹{result.section24bDeduction.toLocaleString("en-IN")}</Text>
        </View>

        <View style={styles.resRow}>
          <Text style={styles.resLabel}>Section 80EEA Extra Claimed:</Text>
          <Text style={result.section80eeaDeduction > 0 ? styles.valGreen : styles.valRed}>
            ₹{result.section80eeaDeduction.toLocaleString("en-IN")}
          </Text>
        </View>

        <View style={[styles.resRow, styles.divider]}>
          <Text style={styles.totalLabel}>Total Combined Tax Shelter:</Text>
          <Text style={styles.totalVal}>
            ₹{result.totalCombinedInterestDeduction.toLocaleString("en-IN")} / ₹
            {COMBINED_MAX_INTEREST_SHELTER.toLocaleString("en-IN")}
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
    backgroundColor: "#0284c7",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  tagText: {
    color: "#e0f2fe",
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
  dateInput: {
    flex: 1,
    marginHorizontal: 6,
    paddingVertical: 5,
  },
  dateHint: {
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
  resRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginVertical: 2,
  },
  divider: {
    borderTopWidth: 1,
    borderTopColor: "#334155",
    paddingTop: 6,
    marginTop: 6,
  },
  resLabel: {
    fontSize: 12,
    color: "#94a3b8",
  },
  valBlue: {
    fontSize: 13,
    color: "#38bdf8",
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
  totalLabel: {
    fontSize: 13,
    color: "#f8fafc",
    fontWeight: "700",
  },
  totalVal: {
    fontSize: 14,
    color: "#4ade80",
    fontWeight: "800",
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

