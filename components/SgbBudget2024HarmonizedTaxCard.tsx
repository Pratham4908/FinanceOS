import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from "react-native";
import {
  calculateSgbBudget2024TaxStatus,
  SgbRedemptionChannel,
} from "@/lib/sgbBudget2024HarmonizedTaxRules";

export function SgbBudget2024HarmonizedTaxCard() {
  const [purchasePriceInput, setPurchasePriceInput] = useState<string>("5000"); // ₹5,000/g
  const [salePriceInput, setSalePriceInput] = useState<string>("7200"); // ₹7,200/g
  const [gramsInput, setGramsInput] = useState<string>("50"); // 50g
  const [holdingMonthsInput, setHoldingMonthsInput] = useState<string>("18"); // 18m
  const [channel, setChannel] = useState<SgbRedemptionChannel>("SECONDARY_STOCK_EXCHANGE_SALE");
  const [otherLtcgInput, setOtherLtcgInput] = useState<string>("100000"); // 1L other LTCG

  const purchasePricePerGram = parseFloat(purchasePriceInput) || 0;
  const saleOrRedemptionPricePerGram = parseFloat(salePriceInput) || 0;
  const totalGramsSold = parseFloat(gramsInput) || 0;
  const holdingPeriodMonths = parseInt(holdingMonthsInput, 10) || 0;
  const otherLtcgGainsAvailableForSetoff = parseFloat(otherLtcgInput) || 0;

  const result = calculateSgbBudget2024TaxStatus({
    purchasePricePerGram,
    saleOrRedemptionPricePerGram,
    totalGramsSold,
    holdingPeriodMonths,
    redemptionChannel: channel,
    otherLtcgGainsAvailableForSetoff,
    taxpayerSlabRatePercent: 30,
  });

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 364 • SGB TAX</Text>
        </View>
        <Text style={styles.headerSubtitle}>Budget 2024 Harmonization</Text>
      </View>

      <Text style={styles.title}>SGB Secondary Market Loss &amp; Budget 2024 Harmonization</Text>
      <Text style={styles.description}>
        Harmonized capital gains engine reflecting the Finance (No. 2) Act, 2024. Contrasts RBI redemption (100% tax-free under
        Sec 47(viic)) against secondary exchange trading with a 12-month LTCG threshold at 12.5% and Section 70 loss set-off.
      </Text>

      {/* Redemption Channel Switch */}
      <Text style={styles.sectionLabel}>REDEMPTION / DISPOSAL CHANNEL</Text>
      <View style={styles.channelRow}>
        <TouchableOpacity
          style={[styles.chanBtn, channel === "DIRECT_RBI_REDEMPTION_WINDOW" && styles.chanBtnActive]}
          onPress={() => setChannel("DIRECT_RBI_REDEMPTION_WINDOW")}
        >
          <Text style={[styles.chanBtnText, channel === "DIRECT_RBI_REDEMPTION_WINDOW" && styles.chanBtnTextActive]}>
            RBI Direct Window (Sec 47(viic))
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.chanBtn, channel === "SECONDARY_STOCK_EXCHANGE_SALE" && styles.chanBtnActive]}
          onPress={() => setChannel("SECONDARY_STOCK_EXCHANGE_SALE")}
        >
          <Text style={[styles.chanBtnText, channel === "SECONDARY_STOCK_EXCHANGE_SALE" && styles.chanBtnTextActive]}>
            NSE / BSE Secondary Trade
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Purchase Price / g (₹)</Text>
          <TextInput
            style={styles.input}
            value={purchasePriceInput}
            onChangeText={setPurchasePriceInput}
            keyboardType="numeric"
            placeholder="5000"
            placeholderTextColor="#64748B"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Sale / Payout Price / g (₹)</Text>
          <TextInput
            style={styles.input}
            value={salePriceInput}
            onChangeText={setSalePriceInput}
            keyboardType="numeric"
            placeholder="7200"
            placeholderTextColor="#64748B"
          />
        </View>
      </View>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Quantity (Grams)</Text>
          <TextInput
            style={styles.input}
            value={gramsInput}
            onChangeText={setGramsInput}
            keyboardType="numeric"
            placeholder="50"
            placeholderTextColor="#64748B"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Holding Period (Months)</Text>
          <TextInput
            style={styles.input}
            value={holdingMonthsInput}
            onChangeText={setHoldingMonthsInput}
            keyboardType="numeric"
            placeholder="18"
            placeholderTextColor="#64748B"
          />
        </View>
      </View>

      {channel === "SECONDARY_STOCK_EXCHANGE_SALE" && (
        <View style={styles.inputContainer}>
          <Text style={styles.label}>Other LTCG (Real Estate / Equity) for Set-off (₹)</Text>
          <TextInput
            style={styles.input}
            value={otherLtcgInput}
            onChangeText={setOtherLtcgInput}
            keyboardType="numeric"
            placeholder="100000"
            placeholderTextColor="#64748B"
          />
        </View>
      )}

      {/* Metrics Result */}
      <View style={styles.metricsBox}>
        <View style={styles.metricRow}>
          <Text style={styles.metricLabel}>Total Gross Realization</Text>
          <Text style={[styles.metricValue, { color: "#F8FAFC" }]}>
            ₹{Math.round(result.totalGrossRealization).toLocaleString("en-IN")}
          </Text>
        </View>
        <View style={styles.metricRow}>
          <Text style={styles.metricLabel}>Net Capital Gain / (Loss)</Text>
          <Text style={[styles.metricValue, { color: result.isLoss ? "#F87171" : "#34D399" }]}>
            {result.isLoss ? "-" : "+"}₹{Math.round(Math.abs(result.netGainOrLoss)).toLocaleString("en-IN")}
          </Text>
        </View>
        <View style={styles.metricRow}>
          <Text style={styles.metricLabel}>Holding Period Status</Text>
          <Text style={[styles.metricValue, { color: "#38BDF8" }]}>
            {result.holdingClassification} (&gt;12m Budget 2024 Rule)
          </Text>
        </View>
        <View style={styles.metricRow}>
          <Text style={styles.metricLabel}>Statutory Tax Rate Applicable</Text>
          <Text style={[styles.metricValue, { color: result.is100PercentExemptUnderSection47viic ? "#34D399" : "#F8FAFC" }]}>
            {result.is100PercentExemptUnderSection47viic ? "0% (Sec 47(viic) 100% Exempt)" : `${result.statutoryTaxRatePercent}%`}
          </Text>
        </View>
        <View style={styles.metricRow}>
          <Text style={styles.metricLabel}>Capital Gains Tax Payable</Text>
          <Text style={[styles.metricValue, { color: result.taxPayable > 0 ? "#F87171" : "#34D399" }]}>
            ₹{Math.round(result.taxPayable).toLocaleString("en-IN")}
          </Text>
        </View>
        {result.isLoss && (
          <View style={[styles.metricRow, { borderBottomWidth: 0 }]}>
            <Text style={styles.metricLabel}>Sec 70 Set-off Against Other LTCG</Text>
            <Text style={[styles.metricValue, { color: "#34D399" }]}>
              ₹{Math.round(result.otherLtcgAbsorbedByLoss).toLocaleString("en-IN")}
            </Text>
          </View>
        )}
      </View>

      {result.notes.map((note: string, idx: number) => (
        <View key={idx} style={styles.noteItem}>
          <Text style={styles.noteBullet}>•</Text>
          <Text style={styles.noteText}>{note}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#1E293B",
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#334155",
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  tag: {
    backgroundColor: "#854D0E",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  tagText: {
    color: "#FDE047",
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  headerSubtitle: {
    color: "#94A3B8",
    fontSize: 12,
    fontWeight: "500",
  },
  title: {
    color: "#F8FAFC",
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 6,
  },
  description: {
    color: "#94A3B8",
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 16,
  },
  sectionLabel: {
    color: "#64748B",
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  channelRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 14,
  },
  chanBtn: {
    flex: 1,
    backgroundColor: "#0F172A",
    borderWidth: 1,
    borderColor: "#334155",
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 6,
    alignItems: "center",
  },
  chanBtnActive: {
    backgroundColor: "#854D0E",
    borderColor: "#EAB308",
  },
  chanBtnText: {
    color: "#94A3B8",
    fontSize: 11,
    fontWeight: "600",
    textAlign: "center",
  },
  chanBtnTextActive: {
    color: "#FEF08A",
    fontWeight: "700",
  },
  inputsGrid: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 10,
  },
  inputCol: {
    flex: 1,
  },
  inputContainer: {
    marginBottom: 10,
  },
  label: {
    color: "#CBD5E1",
    fontSize: 12,
    fontWeight: "600",
    marginBottom: 6,
  },
  input: {
    backgroundColor: "#0F172A",
    borderWidth: 1,
    borderColor: "#334155",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: "#F8FAFC",
    fontSize: 14,
  },
  metricsBox: {
    backgroundColor: "#0F172A",
    borderRadius: 12,
    padding: 14,
    marginVertical: 12,
    borderWidth: 1,
    borderColor: "#334155",
  },
  metricRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#1E293B",
  },
  metricLabel: {
    color: "#94A3B8",
    fontSize: 12,
  },
  metricValue: {
    fontSize: 13,
    fontWeight: "700",
  },
  noteItem: {
    flexDirection: "row",
    marginTop: 6,
    alignItems: "flex-start",
  },
  noteBullet: {
    color: "#EAB308",
    fontSize: 14,
    marginRight: 6,
    lineHeight: 18,
  },
  noteText: {
    color: "#94A3B8",
    fontSize: 12,
    lineHeight: 18,
    flex: 1,
  },
});
