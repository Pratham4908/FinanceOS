import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, Switch, TouchableOpacity } from "react-native";
import {
  evaluateSgbRbiPrematureRedemption,
  SGB_MIN_PREMATURE_MONTHS,
  SGB_PERMITTED_EXIT_MONTHS,
} from "@/lib/sgbRbiPrematureRedemptionRules";

export function SgbRbiPrematureRedemptionCard() {
  const [monthsInput, setMonthsInput] = useState<string>("60");
  const [gramsInput, setGramsInput] = useState<string>("50");
  const [issuePriceInput, setIssuePriceInput] = useState<string>("4500");
  const [ibjaAvgInput, setIbjaAvgInput] = useState<string>("7220");
  const [noticeDaysInput, setNoticeDaysInput] = useState<string>("14");
  const [isIndividual, setIsIndividual] = useState<boolean>(true);

  const months = parseInt(monthsInput, 10) || 60;
  const grams = parseFloat(gramsInput) || 1;
  const issuePrice = parseFloat(issuePriceInput) || 0;
  const ibjaRate = parseFloat(ibjaAvgInput) || 0;
  const noticeDays = parseInt(noticeDaysInput, 10) || 10;

  const result = evaluateSgbRbiPrematureRedemption({
    holdingMonthsElapsed: months,
    quantityGrams: grams,
    ibjaDay1ClosingPricePerGram: ibjaRate,
    ibjaDay2ClosingPricePerGram: ibjaRate,
    ibjaDay3ClosingPricePerGram: ibjaRate,
    daysPriorToCouponSubmitted: noticeDays,
    originalIssuePricePerGram: issuePrice,
    isIndividualInvestor: isIndividual,
  });

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 302 • SGB RBI REDEMPTION</Text>
        </View>
        <Text style={styles.headerSubtitle}>5th, 6th & 7th Year Window</Text>
      </View>

      <Text style={styles.title}>SGB Sovereign Buyback & Section 47(viic) Engine</Text>
      <Text style={styles.description}>
        RBI allows early encashment from year 5 on semi-annual coupon dates (with 10 days notice).
        Section 47(viic) ensures 100% tax-free capital gains on redemption with RBI.
      </Text>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Holding Months (≥60)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={monthsInput}
            onChangeText={setMonthsInput}
            placeholder="60"
            placeholderTextColor="#64748b"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Quantity (Grams)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={gramsInput}
            onChangeText={setGramsInput}
            placeholder="50"
            placeholderTextColor="#64748b"
          />
        </View>
      </View>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Issue Price /gm (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={issuePriceInput}
            onChangeText={setIssuePriceInput}
            placeholder="4500"
            placeholderTextColor="#64748b"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={styles.label}>IBJA 3-Day Avg /gm (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={ibjaAvgInput}
            onChangeText={setIbjaAvgInput}
            placeholder="7220"
            placeholderTextColor="#64748b"
          />
        </View>
      </View>

      <View style={styles.inputRow}>
        <Text style={styles.label}>Notice Days Before Coupon (≥10): </Text>
        <TextInput
          style={[styles.input, styles.shortInput]}
          keyboardType="numeric"
          value={noticeDaysInput}
          onChangeText={setNoticeDaysInput}
          placeholder="14"
          placeholderTextColor="#64748b"
        />
      </View>

      <View style={styles.toggleRow}>
        <Text style={styles.toggleLabel}>Individual Investor (Sec 47(viic) Tax-Free):</Text>
        <Switch
          value={isIndividual}
          onValueChange={setIsIndividual}
          thumbColor={isIndividual ? "#34d399" : "#94a3b8"}
        />
      </View>

      <View style={styles.resultBox}>
        <View style={styles.resHeaderRow}>
          <Text style={styles.resHeaderTitle}>RBI Early Exit Status:</Text>
          <Text
            style={[
              styles.rateBadge,
              result.isEligibleForRbiPrematureRedemption
                ? styles.badgeApproved
                : styles.badgeDenied,
            ]}
          >
            {result.isEligibleForRbiPrematureRedemption
              ? "APPROVED FOR RBI REDEMPTION"
              : "INELIGIBLE"}
          </Text>
        </View>

        <View style={styles.statRow}>
          <Text style={styles.statLabel}>Gross Payout from RBI:</Text>
          <Text style={styles.valWhite}>
            ₹{result.grossRedemptionPayout.toLocaleString("en-IN")}
          </Text>
        </View>

        <View style={styles.statRow}>
          <Text style={styles.statLabel}>Total Capital Gain:</Text>
          <Text style={styles.valGreen}>
            +₹{result.totalCapitalGains.toLocaleString("en-IN")} (₹
            {result.capitalGainPerGram.toLocaleString("en-IN")}/gm)
          </Text>
        </View>

        <View style={[styles.statRow, styles.divider]}>
          <Text style={styles.statLabel}>Sec 47(viic) Tax Status:</Text>
          <Text style={styles.valGreen}>100% EXEMPT (₹0 TAX)</Text>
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
        <View style={styles.checklistBox}>
          {result.operationalChecklist.map((item, idx) => (
            <Text key={idx} style={styles.checklistText}>
              ✓ {item}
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
    backgroundColor: "#854d0e",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  tagText: {
    color: "#fde047",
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
  shortInput: {
    width: 60,
    marginLeft: 8,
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
  checklistBox: {
    backgroundColor: "#064e3b",
    borderRadius: 8,
    padding: 8,
  },
  checklistText: {
    color: "#a7f3d0",
    fontSize: 11,
    lineHeight: 15,
    marginVertical: 1,
  },
});

