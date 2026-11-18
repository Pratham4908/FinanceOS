import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, Switch, TouchableOpacity } from "react-native";
import {
  calculateSection194laTds,
  PropertyType,
} from "@/lib/section194laCompulsoryAcquisitionRules";

export function Section194laCompulsoryAcquisitionCard() {
  const [compensationInput, setCompensationInput] = useState<string>("3500000");
  const [propertyType, setPropertyType] = useState<PropertyType>("RESIDENTIAL_OR_COMMERCIAL");
  const [isRfctlarr, setIsRfctlarr] = useState<boolean>(false);
  const [hasValidPan, setHasValidPan] = useState<boolean>(true);

  const compensationAmount = parseFloat(compensationInput) || 0;

  const result = calculateSection194laTds({
    propertyType,
    isAcquiredUnderRfctlarrAct2013: isRfctlarr,
    compensationAmount,
    hasValidPan,
    isResident: true,
  });

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 317 • SEC 194-LA</Text>
        </View>
        <Text style={styles.headerSubtitle}>₹2.5L Threshold</Text>
      </View>

      <Text style={styles.title}>Compulsory Real Estate Acquisition TDS</Text>
      <Text style={styles.description}>
        10% TDS on compensation for compulsory acquisition of immovable property exceeding ₹2,50,000.
        Agricultural land is excluded, and awards under RFCTLARR Act 2013 are 100% immune from tax under Section 96.
      </Text>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Compensation Amount Awarded (₹)</Text>
        <TextInput
          style={styles.input}
          keyboardType="numeric"
          value={compensationInput}
          onChangeText={setCompensationInput}
          placeholder="3500000"
          placeholderTextColor="#64748b"
        />
      </View>

      <View style={styles.typeSelectorRow}>
        <Text style={styles.label}>Property Classification</Text>
        <View style={styles.typeButtons}>
          <TouchableOpacity
            style={[styles.typeBtn, propertyType === "RESIDENTIAL_OR_COMMERCIAL" && styles.typeBtnActive]}
            onPress={() => setPropertyType("RESIDENTIAL_OR_COMMERCIAL")}
          >
            <Text
              style={[
                styles.typeBtnText,
                propertyType === "RESIDENTIAL_OR_COMMERCIAL" && styles.typeBtnTextActive,
              ]}
            >
              Urban / Commercial
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.typeBtn, propertyType === "INDUSTRIAL" && styles.typeBtnActive]}
            onPress={() => setPropertyType("INDUSTRIAL")}
          >
            <Text style={[styles.typeBtnText, propertyType === "INDUSTRIAL" && styles.typeBtnTextActive]}>
              Industrial
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.typeBtn, propertyType === "AGRICULTURAL_LAND" && styles.typeBtnActive]}
            onPress={() => setPropertyType("AGRICULTURAL_LAND")}
          >
            <Text
              style={[
                styles.typeBtnText,
                propertyType === "AGRICULTURAL_LAND" && styles.typeBtnTextActive,
              ]}
            >
              Agricultural Land
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.switchRow}>
        <View style={styles.switchCol}>
          <Text style={styles.switchLabel}>Acquired under RFCTLARR Act, 2013?</Text>
          <Text style={styles.switchSublabel}>Section 96 immunity (Circular 36/2016)</Text>
        </View>
        <Switch
          value={isRfctlarr}
          onValueChange={setIsRfctlarr}
          trackColor={{ false: "#334155", true: "#10b981" }}
          thumbColor="#ffffff"
        />
      </View>

      <View style={styles.switchRow}>
        <View style={styles.switchCol}>
          <Text style={styles.switchLabel}>Valid PAN Furnished?</Text>
          <Text style={styles.switchSublabel}>20% penal TDS if PAN missing</Text>
        </View>
        <Switch
          value={hasValidPan}
          onValueChange={setHasValidPan}
          trackColor={{ false: "#334155", true: "#10b981" }}
          thumbColor="#ffffff"
        />
      </View>

      <View style={[styles.resultCard, result.isTdsApplicable ? styles.tdsActiveBg : styles.tdsExemptBg]}>
        <View style={styles.resultHeader}>
          <Text style={styles.resultStatus}>
            {result.isTdsApplicable ? `TDS APPLICABLE @ ${result.tdsRatePercent}%` : "EXEMPT FROM TDS"}
          </Text>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>TDS Deducted</Text>
            <Text style={[styles.statValue, { color: result.tdsAmount > 0 ? "#f87171" : "#10b981" }]}>
              ₹{result.tdsAmount.toLocaleString("en-IN")}
            </Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Net Payout to Owner</Text>
            <Text style={[styles.statValue, { color: "#38bdf8" }]}>
              ₹{result.netPayoutToOwner.toLocaleString("en-IN")}
            </Text>
          </View>
        </View>

        {result.exemptionGround ? (
          <View style={styles.exemptGroundBox}>
            <Text style={styles.exemptGroundText}>{result.exemptionGround}</Text>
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
    backgroundColor: "rgba(245, 158, 11, 0.15)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "rgba(245, 158, 11, 0.3)",
  },
  tagText: {
    color: "#f59e0b",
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
  inputGroup: {
    marginBottom: 14,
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
  typeSelectorRow: {
    marginBottom: 14,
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
    borderColor: "#f59e0b",
    backgroundColor: "rgba(245, 158, 11, 0.12)",
  },
  typeBtnText: {
    fontSize: 11,
    color: "#94a3b8",
    fontWeight: "600",
  },
  typeBtnTextActive: {
    color: "#f59e0b",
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
  tdsActiveBg: {
    backgroundColor: "rgba(239, 68, 68, 0.08)",
    borderColor: "rgba(239, 68, 68, 0.3)",
  },
  tdsExemptBg: {
    backgroundColor: "rgba(16, 185, 129, 0.08)",
    borderColor: "rgba(16, 185, 129, 0.3)",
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
  exemptGroundBox: {
    backgroundColor: "rgba(16, 185, 129, 0.12)",
    padding: 10,
    borderRadius: 8,
    marginBottom: 10,
  },
  exemptGroundText: {
    color: "#6ee7b7",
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
