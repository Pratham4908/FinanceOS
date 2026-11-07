import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, Switch, TouchableOpacity } from "react-native";
import {
  evaluateSection194iaSdvTds,
  SEC_194IA_THRESHOLD,
  SEC_194IA_STANDARD_RATE,
} from "@/lib/section194iaSdvComparisonRules";

export function Section194iaSdvComparisonCard() {
  const [considerationInput, setConsiderationInput] = useState<string>("6000000");
  const [sdvInput, setSdvInput] = useState<string>("7500000");
  const [isRuralLand, setIsRuralLand] = useState<boolean>(false);
  const [hasValidPan, setHasValidPan] = useState<boolean>(true);

  const consideration = parseFloat(considerationInput) || 0;
  const sdv = parseFloat(sdvInput) || 0;

  const result = evaluateSection194iaSdvTds({
    actualSaleConsideration: consideration,
    stampDutyValue: sdv,
    isRuralAgriculturalLand: isRuralLand,
    hasValidSellerPan: hasValidPan,
  });

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 300 • SEC 194-IA (AMENDED)</Text>
        </View>
        <Text style={styles.headerSubtitle}>Higher of SDV vs Price</Text>
      </View>

      <Text style={styles.title}>Property TDS: Stamp Duty vs Price Rule</Text>
      <Text style={styles.description}>
        Post Finance Act 2022: 1% TDS is mandatorily deducted on the HIGHER of actual sale consideration
        or official Stamp Duty Value (circle rate) if either reaches ₹50 Lakhs.
      </Text>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Agreed Consideration (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={considerationInput}
            onChangeText={setConsiderationInput}
            placeholder="6000000"
            placeholderTextColor="#64748b"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Stamp Duty Value (SDV) (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={sdvInput}
            onChangeText={setSdvInput}
            placeholder="7500000"
            placeholderTextColor="#64748b"
          />
        </View>
      </View>

      <View style={styles.toggleRow}>
        <Text style={styles.toggleLabel}>Rural Agricultural Land (Exempt u/s 194-IA):</Text>
        <Switch
          value={isRuralLand}
          onValueChange={setIsRuralLand}
          thumbColor={isRuralLand ? "#34d399" : "#94a3b8"}
        />
      </View>

      <View style={styles.toggleRow}>
        <Text style={styles.toggleLabel}>Valid Seller PAN Furnished:</Text>
        <Switch
          value={hasValidPan}
          onValueChange={setHasValidPan}
          thumbColor={hasValidPan ? "#38bdf8" : "#ef4444"}
        />
      </View>

      <View style={styles.resultBox}>
        <View style={styles.resHeaderRow}>
          <Text style={styles.resHeaderTitle}>Withholding Mandate:</Text>
          <Text
            style={[
              styles.rateBadge,
              result.isTdsApplicable ? styles.badgeDeduct : styles.badgeExempt,
            ]}
          >
            {result.isTdsApplicable
              ? `DEDUCT 1% ON HIGHER BASE`
              : "0% NIL TDS EXEMPT"}
          </Text>
        </View>

        <View style={styles.statRow}>
          <Text style={styles.statLabel}>Assessment Base Chosen:</Text>
          <Text style={styles.valBlue}>
            {result.baseChosenDescription === "STAMP_DUTY_VALUE_IS_HIGHER"
              ? "Stamp Duty Value (Higher)"
              : result.baseChosenDescription === "CONSIDERATION_IS_HIGHER"
              ? "Agreed Price (Higher)"
              : result.baseChosenDescription === "EXEMPT"
              ? "Exempt Rural Land"
              : "Equal"}
          </Text>
        </View>

        <View style={styles.statRow}>
          <Text style={styles.statLabel}>Taxable Base Amount:</Text>
          <Text style={styles.valWhite}>₹{result.baseAmountForTds.toLocaleString("en-IN")}</Text>
        </View>

        <View style={styles.statRow}>
          <Text style={styles.statLabel}>TDS Amount to Deduct:</Text>
          <Text style={result.isTdsApplicable ? styles.valRed : styles.valGreen}>
            ₹{result.tdsAmountToDeduct.toLocaleString("en-IN")}
          </Text>
        </View>

        <View style={[styles.statRow, styles.divider]}>
          <Text style={styles.statLabel}>Net Disbursal to Seller:</Text>
          <Text style={styles.valGreen}>
            ₹{result.netPayableToSeller.toLocaleString("en-IN")}
          </Text>
        </View>
      </View>

      <View style={styles.notesBox}>
        {result.statutoryNotes.map((note, idx) => (
          <Text key={idx} style={styles.noteText}>
            • {note}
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
    backgroundColor: "#1e3a8a",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  tagText: {
    color: "#93c5fd",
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
    fontSize: 11,
    fontWeight: "800",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  badgeDeduct: {
    backgroundColor: "#7f1d1d",
    color: "#fca5a5",
  },
  badgeExempt: {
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
  valBlue: {
    fontSize: 12,
    color: "#38bdf8",
    fontWeight: "700",
  },
  valWhite: {
    fontSize: 13,
    color: "#f8fafc",
    fontWeight: "700",
  },
  valRed: {
    fontSize: 13,
    color: "#f87171",
    fontWeight: "700",
  },
  valGreen: {
    fontSize: 13,
    color: "#4ade80",
    fontWeight: "700",
  },
  notesBox: {
    backgroundColor: "#090d16",
    borderRadius: 8,
    padding: 8,
  },
  noteText: {
    color: "#cbd5e1",
    fontSize: 11,
    lineHeight: 15,
    marginVertical: 1,
  },
});

