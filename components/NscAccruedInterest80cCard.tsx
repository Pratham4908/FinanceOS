import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from "react-native";
import {
  generateNscAccrualSchedule,
  NSC_CURRENT_ANNUAL_RATE,
  NSC_TENURE_YEARS,
} from "@/lib/nscAccruedInterest80cRules";

export function NscAccruedInterest80cCard() {
  const [depositInput, setDepositInput] = useState<string>("100000");

  const deposit = parseFloat(depositInput) || 100000;
  const result = generateNscAccrualSchedule(deposit);

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 298 • NSC (VIII ISSUE)</Text>
        </View>
        <Text style={styles.headerSubtitle}>{NSC_CURRENT_ANNUAL_RATE}% Compounding</Text>
      </View>

      <Text style={styles.title}>NSC Accrued Interest Deemed Reinvestment</Text>
      <Text style={styles.description}>
        Interest accruing in Years 1 to 4 is deemed to be reinvested into NSC and qualifies for fresh
        Section 80C deductions each year! Only Year 5 maturity interest is taxed without 80C shelter.
      </Text>

      <View style={styles.inputRow}>
        <Text style={styles.label}>Principal Deposit (₹): </Text>
        <TextInput
          style={styles.input}
          keyboardType="numeric"
          value={depositInput}
          onChangeText={setDepositInput}
          placeholder="100000"
          placeholderTextColor="#64748b"
        />
      </View>

      <View style={styles.tableBox}>
        <View style={styles.tableHeader}>
          <Text style={[styles.colHeader, styles.colYear]}>Yr</Text>
          <Text style={[styles.colHeader, styles.colBal]}>Opening (₹)</Text>
          <Text style={[styles.colHeader, styles.colInt]}>Accrued Int (₹)</Text>
          <Text style={[styles.colHeader, styles.col80C]}>80C Reinvest</Text>
        </View>

        {result.schedule.map((row) => (
          <View key={row.yearNumber} style={styles.tableRow}>
            <Text style={[styles.cellText, styles.colYear]}>Y{row.yearNumber}</Text>
            <Text style={[styles.cellText, styles.colBal]}>
              {row.openingBalance.toLocaleString("en-IN")}
            </Text>
            <Text style={[styles.cellText, styles.colInt]}>
              +{row.interestAccruedDuringYear.toLocaleString("en-IN")}
            </Text>
            <Text
              style={[
                styles.col80C,
                row.isEligibleForSection80CReinvestment ? styles.badge80CYes : styles.badge80CNo,
              ]}
            >
              {row.isEligibleForSection80CReinvestment
                ? `₹${row.eligible80cAmount.toLocaleString("en-IN")}`
                : "Taxable (0)"}
            </Text>
          </View>
        ))}
      </View>

      <View style={styles.payoutHighlight}>
        <View style={styles.payoutCol}>
          <Text style={styles.payoutLabel}>TOTAL MATURITY PAYOUT</Text>
          <Text style={styles.payoutValGreen}>
            ₹{result.totalMaturityPayout.toLocaleString("en-IN")}
          </Text>
          <Text style={styles.payoutSub}>
            Total Interest: +₹{result.totalInterestEarned.toLocaleString("en-IN")}
          </Text>
        </View>

        <View style={styles.payoutCol}>
          <Text style={styles.payoutLabel}>TOTAL 80C REINVESTED</Text>
          <Text style={styles.payoutValBlue}>
            ₹{result.totalEligible80cReinvestmentYears1To4.toLocaleString("en-IN")}
          </Text>
          <Text style={styles.payoutSub}>Accumulated Years 1-4</Text>
        </View>
      </View>

      <View style={styles.advisoryBox}>
        {result.taxAdvisory.map((item, idx) => (
          <Text key={idx} style={styles.advisoryText}>
            • {item}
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
    backgroundColor: "#166534",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  tagText: {
    color: "#86efac",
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
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
  },
  label: {
    fontSize: 12,
    color: "#94a3b8",
    fontWeight: "600",
  },
  input: {
    flex: 1,
    backgroundColor: "#1e293b",
    color: "#f8fafc",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 13,
    borderWidth: 1,
    borderColor: "#334155",
  },
  tableBox: {
    backgroundColor: "#1e293b",
    borderRadius: 10,
    padding: 10,
    marginBottom: 8,
  },
  tableHeader: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#334155",
    paddingBottom: 4,
    marginBottom: 4,
  },
  colHeader: {
    fontSize: 10,
    fontWeight: "700",
    color: "#94a3b8",
  },
  tableRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 3,
  },
  cellText: {
    fontSize: 11,
    color: "#cbd5e1",
  },
  colYear: {
    width: "10%",
    color: "#38bdf8",
    fontWeight: "700",
  },
  colBal: {
    width: "30%",
  },
  colInt: {
    width: "30%",
    color: "#4ade80",
    fontWeight: "600",
  },
  col80C: {
    width: "30%",
    textAlign: "right",
    fontSize: 11,
    fontWeight: "700",
  },
  badge80CYes: {
    color: "#38bdf8",
  },
  badge80CNo: {
    color: "#f87171",
  },
  payoutHighlight: {
    flexDirection: "row",
    backgroundColor: "#1e293b",
    borderRadius: 10,
    padding: 10,
    marginVertical: 6,
    gap: 8,
  },
  payoutCol: {
    flex: 1,
    alignItems: "center",
  },
  payoutLabel: {
    fontSize: 9,
    color: "#94a3b8",
    fontWeight: "700",
    letterSpacing: 0.6,
  },
  payoutValGreen: {
    fontSize: 16,
    color: "#4ade80",
    fontWeight: "800",
    marginVertical: 2,
  },
  payoutValBlue: {
    fontSize: 16,
    color: "#38bdf8",
    fontWeight: "800",
    marginVertical: 2,
  },
  payoutSub: {
    fontSize: 10,
    color: "#cbd5e1",
  },
  advisoryBox: {
    backgroundColor: "#090d16",
    borderRadius: 8,
    padding: 8,
  },
  advisoryText: {
    color: "#cbd5e1",
    fontSize: 11,
    lineHeight: 15,
    marginVertical: 1,
  },
});

