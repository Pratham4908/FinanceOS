import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, Switch, TouchableOpacity } from "react-native";
import {
  resolve194QVs206C1HHierarchy,
  SEC_10_CRORE_TURNOVER_THRESHOLD,
  SEC_50_LAKH_PURCHASE_THRESHOLD,
} from "@/lib/section194qVs206c1hHierarchyRules";

export function Section194qVs206c1hCard() {
  const [buyerTurnoverInput, setBuyerTurnoverInput] = useState<string>("150000000"); // 15 Cr
  const [sellerTurnoverInput, setSellerTurnoverInput] = useState<string>("120000000"); // 12 Cr
  const [txValueInput, setTxValueInput] = useState<string>("8000000"); // 80 Lakhs
  const [hasSellerPan, setHasSellerPan] = useState<boolean>(true);
  const [hasBuyerPan, setHasBuyerPan] = useState<boolean>(true);

  const buyerTurnover = parseFloat(buyerTurnoverInput) || 0;
  const sellerTurnover = parseFloat(sellerTurnoverInput) || 0;
  const txValue = parseFloat(txValueInput) || 0;

  const result = resolve194QVs206C1HHierarchy({
    buyerTurnoverPrecedingFy: buyerTurnover,
    sellerTurnoverPrecedingFy: sellerTurnover,
    transactionValue: txValue,
    cumulativeFyPurchases: 0,
    hasValidSellerPan: hasSellerPan,
    hasValidBuyerPan: hasBuyerPan,
  });

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 305 • SEC 194Q VS 206C(1H)</Text>
        </View>
        <Text style={styles.headerSubtitle}>TDS vs TCS Precedence</Text>
      </View>

      <Text style={styles.title}>Buyer TDS vs Seller TCS Hierarchy Sentinel</Text>
      <Text style={styles.description}>
        Resolves B2B commerce tax collision on goods over ₹50 Lakhs. By statutory mandate (206C(1H) 2nd Proviso),
        Section 194Q Buyer TDS overrides Seller TCS, preventing duplicate tax withholding!
      </Text>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Buyer Prior FY Turnover (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={buyerTurnoverInput}
            onChangeText={setBuyerTurnoverInput}
            placeholder="150000000"
            placeholderTextColor="#64748b"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Seller Prior FY Turnover (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={sellerTurnoverInput}
            onChangeText={setSellerTurnoverInput}
            placeholder="120000000"
            placeholderTextColor="#64748b"
          />
        </View>
      </View>

      <View style={styles.inputRow}>
        <Text style={styles.label}>Trade Value of Goods (₹): </Text>
        <TextInput
          style={[styles.input, styles.fullInput]}
          keyboardType="numeric"
          value={txValueInput}
          onChangeText={setTxValueInput}
          placeholder="8000000"
          placeholderTextColor="#64748b"
        />
      </View>

      <View style={styles.toggleRow}>
        <Text style={styles.toggleLabel}>Seller Valid PAN on Record:</Text>
        <Switch
          value={hasSellerPan}
          onValueChange={setHasSellerPan}
          thumbColor={hasSellerPan ? "#38bdf8" : "#ef4444"}
        />
      </View>

      <View style={styles.toggleRow}>
        <Text style={styles.toggleLabel}>Buyer Valid PAN on Record:</Text>
        <Switch
          value={hasBuyerPan}
          onValueChange={setHasBuyerPan}
          thumbColor={hasBuyerPan ? "#34d399" : "#ef4444"}
        />
      </View>

      <View style={styles.resultBox}>
        <View style={styles.resHeaderRow}>
          <Text style={styles.resHeaderTitle}>Hierarchy Resolution:</Text>
          <Text
            style={[
              styles.rateBadge,
              result.governingSection === "SECTION_194Q_TDS"
                ? styles.badgeTds
                : result.governingSection === "SECTION_206C_1H_TCS"
                ? styles.badgeTcs
                : styles.badgeNone,
            ]}
          >
            {result.governingSection === "SECTION_194Q_TDS"
              ? "BUYER 194Q TDS (OVERRIDE)"
              : result.governingSection === "SECTION_206C_1H_TCS"
              ? "SELLER 206C(1H) TCS"
              : "EXEMPT (NO WITHHOLDING)"}
          </Text>
        </View>

        <View style={styles.statRow}>
          <Text style={styles.statLabel}>Taxable Base (Above ₹50L):</Text>
          <Text style={styles.valWhite}>
            ₹{result.taxableBaseAmountAbove50L.toLocaleString("en-IN")}
          </Text>
        </View>

        <View style={styles.statRow}>
          <Text style={styles.statLabel}>Withholding Rate:</Text>
          <Text style={styles.valBlue}>{result.effectiveRatePercent}%</Text>
        </View>

        <View style={[styles.statRow, styles.divider]}>
          <Text style={styles.statLabel}>Withholding Tax Amount:</Text>
          <Text style={styles.valGreen}>
            ₹{result.withholdingAmount.toLocaleString("en-IN")}
          </Text>
        </View>

        <View style={styles.explanationBox}>
          <Text style={styles.explanationText}>⚖️ {result.precedenceExplanation}</Text>
        </View>
      </View>

      <View style={styles.guidanceBox}>
        {result.accountingGuidance.map((item, idx) => (
          <Text key={idx} style={styles.guidanceText}>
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
    backgroundColor: "#1e1b4b",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  tagText: {
    color: "#c7d2fe",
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
  fullInput: {
    flex: 1,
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
  badgeTds: {
    backgroundColor: "#1e3a8a",
    color: "#93c5fd",
  },
  badgeTcs: {
    backgroundColor: "#78350f",
    color: "#fde047",
  },
  badgeNone: {
    backgroundColor: "#065f46",
    color: "#6ee7b7",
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
  explanationBox: {
    backgroundColor: "#0c4a6e",
    borderRadius: 6,
    padding: 8,
    marginTop: 6,
  },
  explanationText: {
    color: "#bae6fd",
    fontSize: 11,
    lineHeight: 15,
  },
  guidanceBox: {
    backgroundColor: "#090d16",
    borderRadius: 8,
    padding: 8,
  },
  guidanceText: {
    color: "#cbd5e1",
    fontSize: 11,
    lineHeight: 15,
    marginVertical: 1,
  },
});
