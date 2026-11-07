import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, Switch, TouchableOpacity } from "react-native";
import { evaluateSection54bExemption } from "@/lib/section54bAgriculturalReinvestmentRules";

export function Section54bAgriculturalCard() {
  const [saleConsiderationInput, setSaleConsiderationInput] = useState<string>("5000000");
  const [costInput, setCostInput] = useState<string>("2000000");
  const [newLandCostInput, setNewLandCostInput] = useState<string>("2500000");
  const [cgasDepositInput, setCgasDepositInput] = useState<string>("500000");
  const [holdingMonthsInput, setHoldingMonthsInput] = useState<string>("36");
  const [usedForAgri2Yrs, setUsedForAgri2Yrs] = useState<boolean>(true);
  const [isUrbanLand, setIsUrbanLand] = useState<boolean>(true);
  const [isIndividualOrHuf, setIsIndividualOrHuf] = useState<boolean>(true);

  const sale = parseFloat(saleConsiderationInput) || 0;
  const cost = parseFloat(costInput) || 0;
  const newLand = parseFloat(newLandCostInput) || 0;
  const cgas = parseFloat(cgasDepositInput) || 0;
  const holdingMonths = parseInt(holdingMonthsInput, 10) || 0;

  const result = evaluateSection54bExemption({
    netSaleConsideration: sale,
    indexedOrDirectCostOfAcquisition: cost,
    wasUsedForAgricultureAtLeast2Years: usedForAgri2Yrs,
    costOfNewAgriculturalLandPurchased: newLand,
    amountDepositedInCgasBeforeItrDueDate: cgas,
    holdingPeriodMonthsOfTransferredLand: holdingMonths,
    isIndividualOrHuf,
    isUrbanAgriculturalLand: isUrbanLand,
  });

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 289 • SEC 54B</Text>
        </View>
        <Text style={styles.headerSubtitle}>Urban Agri-Land Capital Gains</Text>
      </View>

      <Text style={styles.title}>Agricultural Land Reinvestment Exemption</Text>
      <Text style={styles.description}>
        Reinvest capital gains from urban agricultural land (used for ≥2 years) into new agricultural land
        or CGAS 1988 within 2 years for 100% tax shelter.
      </Text>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Sale Consideration (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={saleConsiderationInput}
            onChangeText={setSaleConsiderationInput}
            placeholder="5000000"
            placeholderTextColor="#64748b"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Cost of Land (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={costInput}
            onChangeText={setCostInput}
            placeholder="2000000"
            placeholderTextColor="#64748b"
          />
        </View>
      </View>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>New Land Purchased (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={newLandCostInput}
            onChangeText={setNewLandCostInput}
            placeholder="2500000"
            placeholderTextColor="#64748b"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={styles.label}>CGAS Deposit (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={cgasDepositInput}
            onChangeText={setCgasDepositInput}
            placeholder="500000"
            placeholderTextColor="#64748b"
          />
        </View>
      </View>

      <View style={styles.toggleRow}>
        <Text style={styles.toggleLabel}>Is Urban Agricultural Land:</Text>
        <Switch
          value={isUrbanLand}
          onValueChange={setIsUrbanLand}
          thumbColor={isUrbanLand ? "#38bdf8" : "#94a3b8"}
        />
      </View>

      <View style={styles.toggleRow}>
        <Text style={styles.toggleLabel}>Used for Agri ≥ 2 Years Prior:</Text>
        <Switch
          value={usedForAgri2Yrs}
          onValueChange={setUsedForAgri2Yrs}
          thumbColor={usedForAgri2Yrs ? "#34d399" : "#ef4444"}
        />
      </View>

      <View style={styles.resultBox}>
        <View style={styles.resultHeader}>
          <Text style={styles.resTypeLabel}>
            Classification:{" "}
            <Text style={styles.resTypeVal}>
              {result.capitalGainType === "LTCG"
                ? "Long-Term Capital Gain"
                : result.capitalGainType === "STCG"
                ? "Short-Term Capital Gain"
                : "Rural Non-Capital Asset"}
            </Text>
          </Text>
        </View>

        <View style={styles.statRow}>
          <Text style={styles.statLabel}>Gross Capital Gain:</Text>
          <Text style={styles.statVal}>₹{result.totalCapitalGainGenerated.toLocaleString("en-IN")}</Text>
        </View>

        <View style={styles.statRow}>
          <Text style={styles.statLabel}>Section 54B Exemption:</Text>
          <Text style={styles.valGreen}>- ₹{result.exemptCapitalGainUnder54B.toLocaleString("en-IN")}</Text>
        </View>

        <View style={[styles.statRow, styles.divider]}>
          <Text style={styles.taxableLabel}>Net Taxable Capital Gain:</Text>
          <Text style={result.netTaxableCapitalGain > 0 ? styles.valRed : styles.valGreen}>
            ₹{result.netTaxableCapitalGain.toLocaleString("en-IN")}
          </Text>
        </View>

        {result.isRuralLandCompletelyTaxFree && (
          <View style={styles.ruralNotice}>
            <Text style={styles.ruralNoticeText}>
              🌾 Rural agricultural land is NOT a capital asset under Section 2(14)(iii). Entire gain is 100% tax-free!
            </Text>
          </View>
        )}

        {result.cgasComplianceNote && (
          <View style={styles.cgasNotice}>
            <Text style={styles.cgasNoticeText}>🏦 {result.cgasComplianceNote}</Text>
          </View>
        )}
      </View>

      <View style={styles.lockInBox}>
        <Text style={styles.lockInText}>🔒 {result.threeYearLockInWarning}</Text>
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
    backgroundColor: "#14532d",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  tagText: {
    color: "#4ade80",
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
    marginBottom: 12,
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
    marginTop: 10,
    marginBottom: 8,
  },
  resultHeader: {
    marginBottom: 6,
    paddingBottom: 4,
    borderBottomWidth: 1,
    borderBottomColor: "#334155",
  },
  resTypeLabel: {
    fontSize: 12,
    color: "#94a3b8",
  },
  resTypeVal: {
    color: "#38bdf8",
    fontWeight: "700",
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
    marginTop: 6,
  },
  statLabel: {
    fontSize: 12,
    color: "#94a3b8",
  },
  statVal: {
    fontSize: 12,
    color: "#f8fafc",
    fontWeight: "600",
  },
  valGreen: {
    fontSize: 12,
    color: "#4ade80",
    fontWeight: "700",
  },
  taxableLabel: {
    fontSize: 13,
    color: "#f8fafc",
    fontWeight: "700",
  },
  valRed: {
    fontSize: 13,
    color: "#f87171",
    fontWeight: "800",
  },
  ruralNotice: {
    backgroundColor: "#064e3b",
    borderRadius: 6,
    padding: 8,
    marginTop: 8,
  },
  ruralNoticeText: {
    color: "#6ee7b7",
    fontSize: 11,
    lineHeight: 15,
  },
  cgasNotice: {
    backgroundColor: "#0c4a6e",
    borderRadius: 6,
    padding: 8,
    marginTop: 8,
  },
  cgasNoticeText: {
    color: "#7dd3fc",
    fontSize: 11,
    lineHeight: 15,
  },
  lockInBox: {
    backgroundColor: "#090d16",
    borderRadius: 8,
    padding: 8,
  },
  lockInText: {
    color: "#cbd5e1",
    fontSize: 11,
    lineHeight: 15,
  },
});

