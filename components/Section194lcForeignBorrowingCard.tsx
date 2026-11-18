import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from "react-native";
import {
  calculateSection194lcWithholding,
  BorrowingListingType,
} from "@/lib/section194lcForeignBorrowingRules";

export function Section194lcForeignBorrowingCard() {
  const [interestInput, setInterestInput] = useState<string>("10000000"); // 1 Cr
  const [listingCategory, setListingCategory] = useState<BorrowingListingType>("IFSC_GIFT_CITY_LISTED_EXCHANGE");

  const grossInterestPayableInInr = parseFloat(interestInput) || 0;

  const result = calculateSection194lcWithholding({
    isPayerIndianCompanyOrBusinessTrust: true,
    isPayeeNonResidentOrForeignCompany: true,
    borrowingListingCategory: listingCategory,
    grossInterestPayableInInr,
    payeeHasValidPanOrTaxResidencyCertificate: true,
  });

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 354 • SEC 194-LC</Text>
        </View>
        <Text style={styles.headerSubtitle}>Overseas Borrowing Withholding</Text>
      </View>

      <Text style={styles.title}>Sec 194-LC Foreign Borrowings Concessional TDS (4% / 5%)</Text>
      <Text style={styles.description}>
        Concessional withholding tax on overseas foreign currency borrowing interest paid to non-residents. Super-concessional 4%
        rate for bonds listed in IFSC GIFT City vs 5% standard rate, shielding lenders from regular 20% non-resident tax.
      </Text>

      {/* Listing Venue Selector */}
      <View style={styles.tabRow}>
        <TouchableOpacity
          style={[styles.tabBtn, listingCategory === "IFSC_GIFT_CITY_LISTED_EXCHANGE" && styles.tabBtnActive]}
          onPress={() => setListingCategory("IFSC_GIFT_CITY_LISTED_EXCHANGE")}
        >
          <Text
            style={[styles.tabText, listingCategory === "IFSC_GIFT_CITY_LISTED_EXCHANGE" && styles.tabTextActive]}
          >
            IFSC GIFT City Listed (4% TDS)
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabBtn, listingCategory === "STANDARD_FOREIGN_CURRENCY_LOAN_OR_BOND" && styles.tabBtnActive]}
          onPress={() => setListingCategory("STANDARD_FOREIGN_CURRENCY_LOAN_OR_BOND")}
        >
          <Text
            style={[styles.tabText, listingCategory === "STANDARD_FOREIGN_CURRENCY_LOAN_OR_BOND" && styles.tabTextActive]}
          >
            Standard Foreign Loan / Bond (5%)
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.singleInputRow}>
        <Text style={styles.label}>Gross Interest Remitted Overseas (₹ INR Equivalent)</Text>
        <TextInput
          style={styles.input}
          keyboardType="numeric"
          value={interestInput}
          onChangeText={setInterestInput}
          placeholder="10000000"
          placeholderTextColor="#71717A"
        />
      </View>

      <View style={styles.kpiContainer}>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>Effective Withholding Rate</Text>
          <Text style={styles.kpiValueGreen}>{result.effectiveTdsRatePercent.toFixed(2)}%</Text>
          <Text style={styles.kpiSub}>Base {result.statutoryBaseTdsRatePercent}% + 4% Cess</Text>
        </View>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>Total TDS Withheld</Text>
          <Text style={styles.kpiValueGreen}>₹{result.totalTdsWithheld.toLocaleString("en-IN")}</Text>
          <Text style={styles.kpiSub}>Form 27Q Remittance</Text>
        </View>
      </View>

      <View style={styles.kpiContainer}>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>Net Remitted to Lender</Text>
          <Text style={styles.kpiValue}>₹{result.netInterestRemittedOverseas.toLocaleString("en-IN")}</Text>
          <Text style={styles.kpiSub}>Net Inflow Overseas</Text>
        </View>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>Tax Arbitrage Savings</Text>
          <Text style={styles.kpiValueGreen}>₹{result.taxSavingsVersusStandard20PercentRate.toLocaleString("en-IN")}</Text>
          <Text style={styles.kpiSub}>Vs 20.8% Non-Resident Tax</Text>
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
    paddingHorizontal: 6,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#3F3F46",
  },
  tabBtnActive: {
    backgroundColor: "rgba(59, 130, 246, 0.15)",
    borderColor: "#3B82F6",
  },
  tabText: {
    color: "#A1A1AA",
    fontSize: 11,
    fontWeight: "600",
    textAlign: "center",
  },
  tabTextActive: {
    color: "#60A5FA",
    fontWeight: "700",
  },
  singleInputRow: {
    marginBottom: 12,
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
