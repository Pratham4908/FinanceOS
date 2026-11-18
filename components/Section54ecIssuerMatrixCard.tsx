import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from "react-native";
import {
  evaluateSection54ecIssuerMatrix,
  Section54ecIssuerCode,
  NOTIFIED_54EC_ISSUERS,
  SEC_54EC_STATUTORY_MAX_CEILING,
  SEC_54EC_COUPON_RATE,
} from "@/lib/section54ecIssuerMatrixRules";

export function Section54ecIssuerMatrixCard() {
  const [issuer, setIssuer] = useState<Section54ecIssuerCode>("REC");
  const [investmentInput, setInvestmentInput] = useState<string>("5000000");
  const [monthsInput, setMonthsInput] = useState<string>("3");
  const [slabInput, setSlabInput] = useState<string>("30");

  const investment = parseFloat(investmentInput) || 0;
  const months = parseInt(monthsInput, 10) || 0;
  const slab = parseFloat(slabInput) || 30;

  const result = evaluateSection54ecIssuerMatrix({
    totalInvestmentAmount: investment,
    selectedIssuer: issuer,
    monthsSinceTransferDate: months,
    taxpayerMarginalSlabPercent: slab,
  });

  const issuersList: Section54ecIssuerCode[] = ["REC", "PFC", "NHAI", "IRFC"];

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 309 • SEC 54EC ISSUERS</Text>
        </View>
        <Text style={styles.headerSubtitle}>{SEC_54EC_COUPON_RATE}% AAA CPSE Bonds</Text>
      </View>

      <Text style={styles.title}>Section 54EC Specified Bond Issuer Matrix</Text>
      <Text style={styles.description}>
        Compare notified Central Public Sector Enterprise bonds (REC, PFC, NHAI, IRFC). 5-year lock-in,
        ₹50L maximum statutory ceiling, and 6-month investment window from property sale.
      </Text>

      <View style={styles.issuerRow}>
        {issuersList.map((code) => (
          <TouchableOpacity
            key={code}
            style={[styles.issuerChip, issuer === code && styles.issuerChipActive]}
            onPress={() => setIssuer(code)}
          >
            <Text
              style={[styles.issuerChipText, issuer === code && styles.issuerChipTextActive]}
            >
              {code}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Investment Amount (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={investmentInput}
            onChangeText={setInvestmentInput}
            placeholder="5000000"
            placeholderTextColor="#64748b"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Months Since Transfer (≤6)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={monthsInput}
            onChangeText={setMonthsInput}
            placeholder="3"
            placeholderTextColor="#64748b"
          />
        </View>
      </View>

      <View style={styles.resultBox}>
        <View style={styles.resHeaderRow}>
          <Text style={styles.resHeaderTitle}>{result.issuerDetails.fullName}</Text>
          <Text
            style={[
              styles.rateBadge,
              result.isEligibleForSection54EC ? styles.badgeApproved : styles.badgeDenied,
            ]}
          >
            {result.isEligibleForSection54EC ? "ELIGIBLE 54EC SHIELD" : "DISQUALIFIED (>6 MOS)"}
          </Text>
        </View>

        <View style={styles.statRow}>
          <Text style={styles.statLabel}>Annual Coupon ({SEC_54EC_COUPON_RATE}%):</Text>
          <Text style={styles.valGreen}>
            +₹{result.annualCouponInterestEarned.toLocaleString("en-IN")}/yr
          </Text>
        </View>

        <View style={styles.statRow}>
          <Text style={styles.statLabel}>Payout Timing:</Text>
          <Text style={styles.valWhite}>{result.issuerDetails.annualCouponPayoutMonth}</Text>
        </View>

        <View style={styles.statRow}>
          <Text style={styles.statLabel}>5-Year Cumulative Coupon:</Text>
          <Text style={styles.valBlue}>
            +₹{result.totalFiveYearCumulativeCoupon.toLocaleString("en-IN")}
          </Text>
        </View>

        <View style={[styles.statRow, styles.divider]}>
          <Text style={styles.statLabel}>Principal Redemption at Year 5:</Text>
          <Text style={styles.valWhite}>
            ₹{result.totalPrincipalRedemptionAtYear5.toLocaleString("en-IN")} (Tax-Free)
          </Text>
        </View>
      </View>

      <View style={styles.advisoryBox}>
        {result.statutoryAdvisory.map((item, idx) => (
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
    backgroundColor: "#0369a1",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  tagText: {
    color: "#bae6fd",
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
  issuerRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 10,
  },
  issuerChip: {
    flex: 1,
    backgroundColor: "#1e293b",
    paddingVertical: 7,
    borderRadius: 8,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#334155",
  },
  issuerChipActive: {
    backgroundColor: "#0284c7",
    borderColor: "#38bdf8",
  },
  issuerChipText: {
    fontSize: 12,
    color: "#94a3b8",
    fontWeight: "700",
  },
  issuerChipTextActive: {
    color: "#ffffff",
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
    color: "#f8fafc",
    fontWeight: "700",
    flex: 1,
  },
  rateBadge: {
    fontSize: 10,
    fontWeight: "800",
    paddingHorizontal: 6,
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
  valWhite: {
    fontSize: 12,
    color: "#f8fafc",
    fontWeight: "600",
  },
  valBlue: {
    fontSize: 13,
    color: "#38bdf8",
    fontWeight: "700",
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

