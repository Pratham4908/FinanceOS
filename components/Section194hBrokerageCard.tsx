import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, Switch, TouchableOpacity } from "react-native";
import {
  calculateSection194hTds,
  PayerEntity,
} from "@/lib/section194hBrokerageRules";

export function Section194hBrokerageCard() {
  const [brokerageInput, setBrokerageInput] = useState<string>("100000"); // 1 Lakh
  const [turnoverInput, setTurnoverInput] = useState<string>("50000000"); // 5 Cr
  const [payerType, setPayerType] = useState<PayerEntity>("CORPORATE_OR_FIRM");
  const [isPostOct2024, setIsPostOct2024] = useState<boolean>(true);
  const [hasValidPan, setHasValidPan] = useState<boolean>(true);
  const [isInsuranceComm, setIsInsuranceComm] = useState<boolean>(false);

  const cumulativeBrokeragePaidInFy = parseFloat(brokerageInput) || 0;
  const payerPrecedingYearTurnover = parseFloat(turnoverInput) || 0;

  const result = calculateSection194hTds({
    payerType,
    payerPrecedingYearTurnover,
    isPayerBusinessOrProfession: true,
    cumulativeBrokeragePaidInFy,
    paymentDateIsOnOrAfterOct1_2024: isPostOct2024,
    payeeHasValidPan: hasValidPan,
    isInsuranceCommission: isInsuranceComm,
    isUnderwritingCommission: false,
  });

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 349 • SEC 194-H</Text>
        </View>
        <Text style={styles.headerSubtitle}>Brokerage / Commission TDS</Text>
      </View>

      <Text style={styles.title}>Sec 194-H Commission TDS &amp; Budget 2024 Rate Cut</Text>
      <Text style={styles.description}>
        Finance (No. 2) Act, 2024 rate cut: Slashed TDS from 5% to 2% effective 01.10.2024. ₹15,000 statutory de minimis threshold
        and individual/HUF audit requirement sentinel.
      </Text>

      {/* Payer Entity Type */}
      <View style={styles.tabRow}>
        <TouchableOpacity
          style={[styles.tabBtn, payerType === "CORPORATE_OR_FIRM" && styles.tabBtnActive]}
          onPress={() => setPayerType("CORPORATE_OR_FIRM")}
        >
          <Text style={[styles.tabText, payerType === "CORPORATE_OR_FIRM" && styles.tabTextActive]}>
            Company / Firm (Always Liable)
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabBtn, payerType === "INDIVIDUAL_OR_HUF" && styles.tabBtnActive]}
          onPress={() => setPayerType("INDIVIDUAL_OR_HUF")}
        >
          <Text style={[styles.tabText, payerType === "INDIVIDUAL_OR_HUF" && styles.tabTextActive]}>
            Individual / HUF (Audit Checked)
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Cumulative Commission (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={brokerageInput}
            onChangeText={setBrokerageInput}
            placeholder="100000"
            placeholderTextColor="#71717A"
          />
        </View>

        <View style={styles.inputCol}>
          <Text style={styles.label}>Preceding FY Turnover (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={turnoverInput}
            onChangeText={setTurnoverInput}
            placeholder="50000000"
            placeholderTextColor="#71717A"
          />
        </View>
      </View>

      <View style={styles.toggleRow}>
        <View style={styles.toggleItem}>
          <Text style={styles.toggleLabel}>Post-Oct 1, 2024 (2% Rate Cut)</Text>
          <Switch
            value={isPostOct2024}
            onValueChange={setIsPostOct2024}
            trackColor={{ false: "#27272A", true: "#059669" }}
            thumbColor={isPostOct2024 ? "#34D399" : "#A1A1AA"}
          />
        </View>

        <View style={styles.toggleItem}>
          <Text style={styles.toggleLabel}>Valid PAN Quoted</Text>
          <Switch
            value={hasValidPan}
            onValueChange={setHasValidPan}
            trackColor={{ false: "#27272A", true: "#059669" }}
            thumbColor={hasValidPan ? "#34D399" : "#A1A1AA"}
          />
        </View>
      </View>

      <View style={styles.singleToggleRow}>
        <Text style={styles.toggleLabel}>Is Insurance Commission (Governed by Sec 194D)</Text>
        <Switch
          value={isInsuranceComm}
          onValueChange={setIsInsuranceComm}
          trackColor={{ false: "#27272A", true: "#EF4444" }}
          thumbColor={isInsuranceComm ? "#F87171" : "#A1A1AA"}
        />
      </View>

      <View style={styles.kpiContainer}>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>TDS Withholding Status</Text>
          <Text style={result.isTdsApplicable ? styles.kpiValueGreen : styles.kpiValue}>
            {result.isTdsApplicable ? `${result.applicableTdsRatePercent}% TDS MANDATORY` : "ZERO TDS (EXEMPT)"}
          </Text>
          <Text style={styles.kpiSub}>
            {result.isBudget2024RateCutApplied ? "Budget 2024 2% Cut Active" : "Threshold / Entity Immunity"}
          </Text>
        </View>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>TDS Amount</Text>
          <Text style={styles.kpiValueGreen}>₹{result.tdsDeductible.toLocaleString("en-IN")}</Text>
          <Text style={styles.kpiSub}>Form 26Q Withholding</Text>
        </View>
      </View>

      <View style={styles.kpiContainer}>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>Net Paid to Broker</Text>
          <Text style={styles.kpiValue}>₹{result.netPayableToBroker.toLocaleString("en-IN")}</Text>
          <Text style={styles.kpiSub}>After TDS Withholding</Text>
        </View>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>Statutory Threshold</Text>
          <Text style={styles.kpiValue}>₹{result.statutoryThreshold.toLocaleString("en-IN")}</Text>
          <Text style={styles.kpiSub}>Per Financial Year</Text>
        </View>
      </View>

      {result.exemptionOrDisqualificationReason ? (
        <View style={styles.alertBox}>
          <Text style={styles.alertText}>{result.exemptionOrDisqualificationReason}</Text>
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
    backgroundColor: "rgba(245, 158, 11, 0.15)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(245, 158, 11, 0.3)",
  },
  tagText: {
    color: "#FBBF24",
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
    backgroundColor: "rgba(245, 158, 11, 0.15)",
    borderColor: "#F59E0B",
  },
  tabText: {
    color: "#A1A1AA",
    fontSize: 11,
    fontWeight: "600",
    textAlign: "center",
  },
  tabTextActive: {
    color: "#FBBF24",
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
