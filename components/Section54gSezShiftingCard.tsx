import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, Switch, TouchableOpacity } from "react-native";
import {
  calculateSection54gOr54gaExemption,
  ShiftingDestination,
} from "@/lib/section54gSezShiftingRules";

export function Section54gSezShiftingCard() {
  const [gainsInput, setGainsInput] = useState<string>("8000000");
  const [machineryInput, setMachineryInput] = useState<string>("5000000");
  const [landBuildingInput, setLandBuildingInput] = useState<string>("2500000");
  const [shiftingCostInput, setShiftingCostInput] = useState<string>("800000");
  const [destination, setDestination] = useState<ShiftingDestination>("NON_URBAN_RURAL_AREA_54G");
  const [isUrbanOrigin, setIsUrbanOrigin] = useState<boolean>(true);

  const totalCapitalGains = parseFloat(gainsInput) || 0;
  const newMachineryPlantCost = parseFloat(machineryInput) || 0;
  const newLandBuildingCost = parseFloat(landBuildingInput) || 0;
  const shiftingExpenses = parseFloat(shiftingCostInput) || 0;

  const result = calculateSection54gOr54gaExemption({
    shiftingDestination: destination,
    isShiftingFromDesignatedUrbanArea: isUrbanOrigin,
    totalCapitalGainsFromUrbanTransfer: totalCapitalGains,
    newMachineryPlantCost,
    newLandBuildingCostOrConstruction: newLandBuildingCost,
    actualShiftingAndRelocationExpenses: shiftingExpenses,
    cgasDepositBeforeItrDueDate: 0,
  });

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 332 • SEC 54G & 54GA</Text>
        </View>
        <Text style={styles.headerSubtitle}>SEZ / Rural Relocation</Text>
      </View>

      <Text style={styles.title}>Industrial Undertaking Shifting Exemption</Text>
      <Text style={styles.description}>
        Capital gains tax exemption on shifting industrial machinery, plant, building, or land from congested urban areas
        to non-urban rural areas (Section 54G) or to Special Economic Zones (Section 54GA). Covers moving expenses.
      </Text>

      <View style={styles.typeSelectorRow}>
        <Text style={styles.label}>Relocation Target Destination</Text>
        <View style={styles.typeButtons}>
          <TouchableOpacity
            style={[styles.typeBtn, destination === "NON_URBAN_RURAL_AREA_54G" && styles.typeBtnActive]}
            onPress={() => setDestination("NON_URBAN_RURAL_AREA_54G")}
          >
            <Text
              style={[
                styles.typeBtnText,
                destination === "NON_URBAN_RURAL_AREA_54G" && styles.typeBtnTextActive,
              ]}
            >
              Rural / Non-Urban (54G)
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.typeBtn, destination === "SPECIAL_ECONOMIC_ZONE_54GA" && styles.typeBtnActive]}
            onPress={() => setDestination("SPECIAL_ECONOMIC_ZONE_54GA")}
          >
            <Text
              style={[
                styles.typeBtnText,
                destination === "SPECIAL_ECONOMIC_ZONE_54GA" && styles.typeBtnTextActive,
              ]}
            >
              SEZ Zone (54GA)
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Urban Capital Gain (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={gainsInput}
            onChangeText={setGainsInput}
            placeholder="8000000"
            placeholderTextColor="#64748b"
          />
        </View>

        <View style={styles.inputCol}>
          <Text style={styles.label}>New Machinery / Plant (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={machineryInput}
            onChangeText={setMachineryInput}
            placeholder="5000000"
            placeholderTextColor="#64748b"
          />
        </View>
      </View>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>New Land/Building Cost (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={landBuildingInput}
            onChangeText={setLandBuildingInput}
            placeholder="2500000"
            placeholderTextColor="#64748b"
          />
        </View>

        <View style={styles.inputCol}>
          <Text style={styles.label}>Actual Moving / Shifting Cost (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={shiftingCostInput}
            onChangeText={setShiftingCostInput}
            placeholder="800000"
            placeholderTextColor="#64748b"
          />
        </View>
      </View>

      <View style={styles.switchRow}>
        <View style={styles.switchCol}>
          <Text style={styles.switchLabel}>Origin is Declared Urban Area?</Text>
          <Text style={styles.switchSublabel}>Central government declared urban zone</Text>
        </View>
        <Switch
          value={isUrbanOrigin}
          onValueChange={setIsUrbanOrigin}
          trackColor={{ false: "#334155", true: "#10b981" }}
          thumbColor="#ffffff"
        />
      </View>

      <View style={[styles.resultCard, result.isEligible ? styles.eligibleBg : styles.ineligibleBg]}>
        <View style={styles.resultHeader}>
          <Text style={styles.resultStatus}>
            {result.isEligible
              ? result.is100PercentExempt
                ? `100% EXEMPT UNDER SECTION ${result.governingSection}`
                : `PARTIAL EXEMPTION UNDER SECTION ${result.governingSection}`
              : "SHIFTING EXEMPTION DISQUALIFIED"}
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

        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Total Eligible Expenditure</Text>
            <Text style={[styles.statValue, { color: "#38bdf8" }]}>
              ₹{result.totalEligibleReinvestment.toLocaleString("en-IN")}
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
    backgroundColor: "rgba(59, 130, 246, 0.15)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "rgba(59, 130, 246, 0.3)",
  },
  tagText: {
    color: "#60a5fa",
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
  typeSelectorRow: {
    marginBottom: 12,
  },
  typeButtons: {
    flexDirection: "row",
    gap: 8,
    marginTop: 4,
  },
  typeBtn: {
    flex: 1,
    backgroundColor: "#0f172a",
    borderWidth: 1,
    borderColor: "#334155",
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: "center",
  },
  typeBtnActive: {
    borderColor: "#60a5fa",
    backgroundColor: "rgba(59, 130, 246, 0.12)",
  },
  typeBtnText: {
    fontSize: 11,
    color: "#94a3b8",
    fontWeight: "600",
  },
  typeBtnTextActive: {
    color: "#60a5fa",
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
  switchRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 10,
    borderTopWidth: 1,
    borderColor: "#334155",
  },
  switchCol: {
    flex: 1,
    paddingRight: 10,
  },
  switchLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: "#f1f5f9",
  },
  switchSublabel: {
    fontSize: 11,
    color: "#64748b",
    marginTop: 2,
  },
  resultCard: {
    borderRadius: 12,
    padding: 16,
    marginTop: 16,
    borderWidth: 1,
  },
  eligibleBg: {
    backgroundColor: "rgba(59, 130, 246, 0.08)",
    borderColor: "rgba(59, 130, 246, 0.3)",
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
