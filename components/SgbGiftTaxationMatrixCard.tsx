import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, Switch, TouchableOpacity } from "react-native";
import {
  evaluateSgbGiftTaxation,
  SEC_56_GIFT_EXEMPTION_THRESHOLD,
} from "@/lib/sgbGiftTaxationMatrixRules";

export function SgbGiftTaxationMatrixCard() {
  const [gramsInput, setGramsInput] = useState<string>("50");
  const [currentFmvInput, setCurrentFmvInput] = useState<string>("7500");
  const [donorCostInput, setDonorCostInput] = useState<string>("4500");
  const [isRelative, setIsRelative] = useState<boolean>(true);
  const [holdTillMaturity, setHoldTillMaturity] = useState<boolean>(true);

  const grams = parseFloat(gramsInput) || 0;
  const fmv = parseFloat(currentFmvInput) || 0;
  const donorCost = parseFloat(donorCostInput) || 0;

  const result = evaluateSgbGiftTaxation({
    quantityGrams: grams,
    currentFairMarketPricePerGram: fmv,
    donorOriginalPurchasePricePerGram: donorCost,
    isRecipientRelativeUnderSec56: isRelative,
    holdsGiftUntilRbiRedemption: holdTillMaturity,
  });

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 313 • SGB GIFT TAX</Text>
        </View>
        <Text style={styles.headerSubtitle}>Sec 56(2)(x) &amp; Sec 47(viic)</Text>
      </View>

      <Text style={styles.title}>SGB Gift Taxation &amp; Exemption Transfer</Text>
      <Text style={styles.description}>
        Gift to relative is 100% tax-free under Section 56(2)(x). Non-relative gifts &gt; ₹50k are fully
        taxable. When recipient holds gifted SGBs until RBI maturity, Section 47(viic) tax exemption is fully preserved!
      </Text>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Gift Quantity (Grams)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={gramsInput}
            onChangeText={setGramsInput}
            placeholder="50"
            placeholderTextColor="#64748b"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Current Market /gm (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={currentFmvInput}
            onChangeText={setCurrentFmvInput}
            placeholder="7500"
            placeholderTextColor="#64748b"
          />
        </View>
      </View>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Donor Original Cost /gm (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={donorCostInput}
            onChangeText={setDonorCostInput}
            placeholder="4500"
            placeholderTextColor="#64748b"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Total Gift Value (₹)</Text>
          <View style={styles.readOnlyBox}>
            <Text style={styles.readOnlyText}>
              ₹{result.totalGiftFairMarketValue.toLocaleString("en-IN")}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.toggleRow}>
        <Text style={styles.toggleLabel}>Recipient is a Defined Relative (Spouse/Sibling/Parent):</Text>
        <Switch
          value={isRelative}
          onValueChange={setIsRelative}
          thumbColor={isRelative ? "#34d399" : "#ef4444"}
        />
      </View>

      <View style={styles.toggleRow}>
        <Text style={styles.toggleLabel}>Recipient will hold until final RBI redemption:</Text>
        <Switch
          value={holdTillMaturity}
          onValueChange={setHoldTillMaturity}
          thumbColor={holdTillMaturity ? "#38bdf8" : "#94a3b8"}
        />
      </View>

      <View style={styles.resultBox}>
        <View style={styles.resHeaderRow}>
          <Text style={styles.resHeaderTitle}>Gift Stage Tax Status:</Text>
          <Text
            style={[
              styles.rateBadge,
              result.isTaxableAtGiftStage ? styles.badgeTaxable : styles.badgeExempt,
            ]}
          >
            {result.isTaxableAtGiftStage ? "TAXABLE GIFT (OTHER SOURCES)" : "100% EXEMPT GIFT"}
          </Text>
        </View>

        <View style={styles.statRow}>
          <Text style={styles.statLabel}>Taxable Gift Income:</Text>
          <Text style={result.isTaxableAtGiftStage ? styles.valRed : styles.valGreen}>
            ₹{result.taxableGiftIncomeUnder56_2_x.toLocaleString("en-IN")}
          </Text>
        </View>

        <View style={styles.statRow}>
          <Text style={styles.statLabel}>Deemed Cost of Acquisition (Sec 49(1)):</Text>
          <Text style={styles.valWhite}>
            ₹{result.deemedCostOfAcquisitionPerGram.toLocaleString("en-IN")}/gm
          </Text>
        </View>

        <View style={[styles.statRow, styles.divider]}>
          <Text style={styles.statLabel}>Future RBI Redemption Tax:</Text>
          <Text style={styles.valGreen}>
            {result.isEligibleForSec47viicRedemptionExemption
              ? "100% TAX-FREE (SEC 47(viic))"
              : "LTCG 12.5% TAXABLE (SECONDARY SALE)"}
          </Text>
        </View>
      </View>

      <View style={styles.summaryBox}>
        <Text style={styles.summaryTitle}>Statutory Assessment:</Text>
        <Text style={styles.summaryText}>{result.giftTaxSummary}</Text>
        <Text style={[styles.summaryText, { marginTop: 4 }]}>
          {result.futureRedemptionTaxSummary}
        </Text>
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
  readOnlyBox: {
    backgroundColor: "#182234",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: "#334155",
  },
  readOnlyText: {
    color: "#38bdf8",
    fontSize: 12,
    fontWeight: "700",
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
  badgeExempt: {
    backgroundColor: "#065f46",
    color: "#6ee7b7",
  },
  badgeTaxable: {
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
  valRed: {
    fontSize: 13,
    color: "#f87171",
    fontWeight: "700",
  },
  valWhite: {
    fontSize: 12,
    color: "#f8fafc",
    fontWeight: "600",
  },
  summaryBox: {
    backgroundColor: "#090d16",
    borderRadius: 8,
    padding: 10,
    marginTop: 6,
  },
  summaryTitle: {
    color: "#f8fafc",
    fontSize: 11,
    fontWeight: "700",
    marginBottom: 2,
  },
  summaryText: {
    color: "#cbd5e1",
    fontSize: 11,
    lineHeight: 15,
  },
});

