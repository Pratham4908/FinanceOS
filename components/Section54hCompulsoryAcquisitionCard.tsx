import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, Switch, TouchableOpacity } from "react-native";
import {
  calculateSection54hCompensationExtension,
  ReinvestmentSectionTarget,
} from "@/lib/section54hCompulsoryAcquisitionExtensionRules";

export function Section54hCompulsoryAcquisitionCard() {
  const [compensationInput, setCompensationInput] = useState<string>("5000000"); // 50 Lakhs
  const [ltcgInput, setLtcgInput] = useState<string>("5000000"); // 50 Lakhs
  const [reinvestedInput, setReinvestedInput] = useState<string>("5000000"); // 50 Lakhs
  const [yearsAgoInput, setYearsAgoInput] = useState<string>("3"); // Gazette 3 yrs ago
  const [monthsSinceReceiptInput, setMonthsSinceReceiptInput] = useState<string>("4"); // Received 4 mo ago
  const [reinvestmentTarget, setReinvestmentTarget] = useState<ReinvestmentSectionTarget>("SECTION_54EC_BONDS_6_MONTHS");
  const [isCompulsory, setIsCompulsory] = useState<boolean>(true);

  const compensationAmountReceived = parseFloat(compensationInput) || 0;
  const longTermCapitalGain = parseFloat(ltcgInput) || 0;
  const actualAmountReinvested = parseFloat(reinvestedInput) || 0;
  const dateOfAcquisitionTransferYearsAgo = parseFloat(yearsAgoInput) || 3;
  const monthsElapsedSinceReceiptOfCompensation = parseFloat(monthsSinceReceiptInput) || 4;

  const result = calculateSection54hCompensationExtension({
    isCompulsoryAcquisitionByGovernment: isCompulsory,
    compensationAmountReceived,
    longTermCapitalGain,
    dateOfAcquisitionTransferYearsAgo,
    monthsElapsedSinceReceiptOfCompensation,
    reinvestmentTarget,
    actualAmountReinvested,
  });

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 359 • SEC 54H</Text>
        </View>
        <Text style={styles.headerSubtitle}>Compulsory Acquisition Clock</Text>
      </View>

      <Text style={styles.title}>Sec 54H Reinvestment Clock Extension Sentinel</Text>
      <Text style={styles.description}>
        Extends reinvestment time limits for Sections 54, 54B, 54D, 54EC, and 54F: The statutory clock is reckoned from the
        DATE OF RECEIPT of government compensation, NOT the date of acquisition, protecting assessees from bureaucratic disbursement delays.
      </Text>

      {/* Reinvestment Section Selector */}
      <View style={styles.tabRow}>
        <TouchableOpacity
          style={[styles.tabBtn, reinvestmentTarget === "SECTION_54EC_BONDS_6_MONTHS" && styles.tabBtnActive]}
          onPress={() => setReinvestmentTarget("SECTION_54EC_BONDS_6_MONTHS")}
        >
          <Text style={[styles.tabText, reinvestmentTarget === "SECTION_54EC_BONDS_6_MONTHS" && styles.tabTextActive]}>
            54EC Bonds (6 Months)
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabBtn, reinvestmentTarget === "SECTION_54_HOUSE_PURCHASE_2_YEARS" && styles.tabBtnActive]}
          onPress={() => setReinvestmentTarget("SECTION_54_HOUSE_PURCHASE_2_YEARS")}
        >
          <Text style={[styles.tabText, reinvestmentTarget === "SECTION_54_HOUSE_PURCHASE_2_YEARS" && styles.tabTextActive]}>
            54 House (24 Months)
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabBtn, reinvestmentTarget === "SECTION_54_HOUSE_CONSTRUCTION_3_YEARS" && styles.tabBtnActive]}
          onPress={() => setReinvestmentTarget("SECTION_54_HOUSE_CONSTRUCTION_3_YEARS")}
        >
          <Text style={[styles.tabText, reinvestmentTarget === "SECTION_54_HOUSE_CONSTRUCTION_3_YEARS" && styles.tabTextActive]}>
            54 Build (36 Months)
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Compensation Recd (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={compensationInput}
            onChangeText={setCompensationInput}
            placeholder="5000000"
            placeholderTextColor="#71717A"
          />
        </View>

        <View style={styles.inputCol}>
          <Text style={styles.label}>Long-Term Capital Gain (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={ltcgInput}
            onChangeText={setLtcgInput}
            placeholder="5000000"
            placeholderTextColor="#71717A"
          />
        </View>
      </View>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Acquisition Done (Yrs Ago)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={yearsAgoInput}
            onChangeText={setYearsAgoInput}
            placeholder="3"
            placeholderTextColor="#71717A"
          />
        </View>

        <View style={styles.inputCol}>
          <Text style={styles.label}>Months Since Money Received</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={monthsSinceReceiptInput}
            onChangeText={setMonthsSinceReceiptInput}
            placeholder="4"
            placeholderTextColor="#71717A"
          />
        </View>
      </View>

      <View style={styles.singleInputRow}>
        <Text style={styles.label}>Actual Amount Reinvested (₹)</Text>
        <TextInput
          style={styles.input}
          keyboardType="numeric"
          value={reinvestedInput}
          onChangeText={setReinvestedInput}
          placeholder="5000000"
          placeholderTextColor="#71717A"
        />
      </View>

      <View style={styles.singleToggleRow}>
        <Text style={styles.toggleLabel}>Compulsory Acquisition by Govt (NHAI / Metro / State)</Text>
        <Switch
          value={isCompulsory}
          onValueChange={setIsCompulsory}
          trackColor={{ false: "#27272A", true: "#059669" }}
          thumbColor={isCompulsory ? "#34D399" : "#A1A1AA"}
        />
      </View>

      <View style={styles.kpiContainer}>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>Statutory Clock Origin</Text>
          <Text style={styles.kpiValueGreen}>
            {result.statutoryWindowReckonedFrom === "DATE_OF_COMPENSATION_RECEIPT"
              ? "COMPENSATION RECEIPT"
              : "DATE OF TRANSFER"}
          </Text>
          <Text style={styles.kpiSub}>Under Section 54H</Text>
        </View>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>Permissible Window</Text>
          <Text style={styles.kpiValue}>{result.permissibleReinvestmentMonths} Months</Text>
          <Text style={styles.kpiSub}>Elapsed: {monthsElapsedSinceReceiptOfCompensation} Mo</Text>
        </View>
      </View>

      <View style={styles.kpiContainer}>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>Exempt Capital Gain</Text>
          <Text style={styles.kpiValueGreen}>₹{result.exemptCapitalGain.toLocaleString("en-IN")}</Text>
          <Text style={styles.kpiSub}>Exemption Preserved</Text>
        </View>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>Residual Taxable LTCG</Text>
          <Text style={result.taxableCapitalGain > 0 ? styles.kpiValueRed : styles.kpiValueGreen}>
            ₹{result.taxableCapitalGain.toLocaleString("en-IN")}
          </Text>
          <Text style={styles.kpiSub}>{result.isReinvestmentWithinSection54hWindow ? "Timely Reinvestment" : "Clock Expired"}</Text>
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
    gap: 6,
    marginBottom: 12,
  },
  tabBtn: {
    flex: 1,
    backgroundColor: "#27272A",
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 4,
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
    fontSize: 10,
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
  singleToggleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#27272A",
    borderRadius: 10,
    padding: 12,
    marginVertical: 6,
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
