import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from "react-native";
import {
  calculateSection54fExemption,
  SECTION_54F_STATUTORY_CAP,
} from "@/lib/section54fProportionalCapitalGainsRules";

export function Section54fProportionalCapitalGainsCard() {
  const [netConsInput, setNetConsInput] = useState<string>("8000000");
  const [ltcgInput, setLtcgInput] = useState<string>("5000000");
  const [investInput, setInvestInput] = useState<string>("6000000");
  const [existingHousesInput, setExistingHousesInput] = useState<string>("1");
  const [assetType, setAssetType] = useState<
    "VACANT_PLOT" | "COMMERCIAL_PROPERTY" | "GOLD_JEWELLERY" | "SHARES_SECURITIES" | "RESIDENTIAL_HOUSE"
  >("VACANT_PLOT");

  const netConsideration = parseFloat(netConsInput) || 0;
  const longTermCapitalGain = parseFloat(ltcgInput) || 0;
  const costOfNewResidentialHouse = parseFloat(investInput) || 0;
  const existingHouses = parseInt(existingHousesInput, 10) || 0;

  const result = calculateSection54fExemption({
    transferredAssetType: assetType,
    netConsideration,
    longTermCapitalGain,
    costOfNewResidentialHouse,
    existingResidentialHousesCount: existingHouses,
  });

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 319 • SEC 54F</Text>
        </View>
        <Text style={styles.headerSubtitle}>₹10 Cr Statutory Cap</Text>
      </View>

      <Text style={styles.title}>Proportional Capital Gains Exemption</Text>
      <Text style={styles.description}>
        Exemption on LTCG from transfer of any long-term asset other than a residential house (plots, commercial, gold, shares)
        when reinvested in a residential house. Proportional formula applies when investment is less than net consideration.
      </Text>

      <View style={styles.assetSelectorRow}>
        <Text style={styles.label}>Transferred Asset Type</Text>
        <View style={styles.assetButtons}>
          <TouchableOpacity
            style={[styles.assetBtn, assetType === "VACANT_PLOT" && styles.assetBtnActive]}
            onPress={() => setAssetType("VACANT_PLOT")}
          >
            <Text style={[styles.assetBtnText, assetType === "VACANT_PLOT" && styles.assetBtnTextActive]}>
              Vacant Land
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.assetBtn, assetType === "COMMERCIAL_PROPERTY" && styles.assetBtnActive]}
            onPress={() => setAssetType("COMMERCIAL_PROPERTY")}
          >
            <Text
              style={[
                styles.assetBtnText,
                assetType === "COMMERCIAL_PROPERTY" && styles.assetBtnTextActive,
              ]}
            >
              Commercial
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.assetBtn, assetType === "GOLD_JEWELLERY" && styles.assetBtnActive]}
            onPress={() => setAssetType("GOLD_JEWELLERY")}
          >
            <Text style={[styles.assetBtnText, assetType === "GOLD_JEWELLERY" && styles.assetBtnTextActive]}>
              Gold / PE
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Net Consideration (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={netConsInput}
            onChangeText={setNetConsInput}
            placeholder="8000000"
            placeholderTextColor="#64748b"
          />
        </View>

        <View style={styles.inputCol}>
          <Text style={styles.label}>Total LTCG Gain (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={ltcgInput}
            onChangeText={setLtcgInput}
            placeholder="5000000"
            placeholderTextColor="#64748b"
          />
        </View>
      </View>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>New House Investment (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={investInput}
            onChangeText={setInvestInput}
            placeholder="6000000"
            placeholderTextColor="#64748b"
          />
        </View>

        <View style={styles.inputCol}>
          <Text style={styles.label}>Existing Houses Owned</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={existingHousesInput}
            onChangeText={setExistingHousesInput}
            placeholder="1"
            placeholderTextColor="#64748b"
          />
        </View>
      </View>

      <View style={[styles.resultCard, result.isEligible ? styles.eligibleBg : styles.ineligibleBg]}>
        <View style={styles.resultHeader}>
          <Text style={styles.resultStatus}>
            {result.isEligible ? "SECTION 54F EXEMPTION APPROVED" : "EXEMPTION DISQUALIFIED"}
          </Text>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Exempt Capital Gain</Text>
            <Text style={[styles.statValue, { color: "#10b981" }]}>
              ₹{result.exemptCapitalGain.toLocaleString("en-IN")}
            </Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Taxable Capital Gain</Text>
            <Text style={[styles.statValue, { color: result.taxableCapitalGain > 0 ? "#f59e0b" : "#38bdf8" }]}>
              ₹{result.taxableCapitalGain.toLocaleString("en-IN")}
            </Text>
          </View>
        </View>

        {result.disqualificationReason ? (
          <View style={styles.warningBox}>
            <Text style={styles.warningText}>{result.disqualificationReason}</Text>
          </View>
        ) : null}

        <View style={styles.notesContainer}>
          {result.notes.map((note, idx) => (
            <Text key={idx} style={styles.noteItem}>
              • {note}
            </Text>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#1e293b",
    borderRadius: 16,
    padding: 20,
    marginVertical: 12,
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
    backgroundColor: "rgba(168, 85, 247, 0.15)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "rgba(168, 85, 247, 0.3)",
  },
  tagText: {
    color: "#c084fc",
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  headerSubtitle: {
    color: "#94a3b8",
    fontSize: 12,
    fontWeight: "500",
  },
  title: {
    fontSize: 18,
    fontWeight: "700",
    color: "#f8fafc",
    marginBottom: 6,
  },
  description: {
    fontSize: 13,
    color: "#94a3b8",
    lineHeight: 18,
    marginBottom: 16,
  },
  assetSelectorRow: {
    marginBottom: 14,
  },
  assetButtons: {
    flexDirection: "row",
    gap: 8,
    marginTop: 4,
  },
  assetBtn: {
    flex: 1,
    backgroundColor: "#0f172a",
    borderWidth: 1,
    borderColor: "#334155",
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: "center",
  },
  assetBtnActive: {
    borderColor: "#c084fc",
    backgroundColor: "rgba(168, 85, 247, 0.12)",
  },
  assetBtnText: {
    fontSize: 11,
    color: "#94a3b8",
    fontWeight: "600",
  },
  assetBtnTextActive: {
    color: "#c084fc",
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
    fontSize: 12,
    fontWeight: "600",
    color: "#cbd5e1",
    marginBottom: 6,
  },
  input: {
    backgroundColor: "#0f172a",
    borderWidth: 1,
    borderColor: "#334155",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    color: "#f8fafc",
    fontSize: 14,
  },
  resultCard: {
    borderRadius: 12,
    padding: 16,
    marginTop: 16,
    borderWidth: 1,
  },
  eligibleBg: {
    backgroundColor: "rgba(168, 85, 247, 0.08)",
    borderColor: "rgba(168, 85, 247, 0.3)",
  },
  ineligibleBg: {
    backgroundColor: "rgba(239, 68, 68, 0.08)",
    borderColor: "rgba(239, 68, 68, 0.3)",
  },
  resultHeader: {
    marginBottom: 12,
  },
  resultStatus: {
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 0.5,
    color: "#f8fafc",
  },
  statsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  statBox: {
    flex: 1,
  },
  statLabel: {
    fontSize: 11,
    color: "#94a3b8",
    marginBottom: 2,
  },
  statValue: {
    fontSize: 18,
    fontWeight: "700",
  },
  warningBox: {
    backgroundColor: "rgba(239, 68, 68, 0.15)",
    padding: 10,
    borderRadius: 8,
    marginBottom: 10,
  },
  warningText: {
    color: "#fca5a5",
    fontSize: 12,
    lineHeight: 16,
  },
  notesContainer: {
    borderTopWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    paddingTop: 8,
  },
  noteItem: {
    fontSize: 12,
    color: "#cbd5e1",
    lineHeight: 18,
    marginTop: 2,
  },
});
