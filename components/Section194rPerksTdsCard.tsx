import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, Switch, TouchableOpacity } from "react-native";
import { calculateSection194rTds, PerkType } from "@/lib/section194rPerksTdsRules";

export function Section194rPerksTdsCard() {
  const [perkValueInput, setPerkValueInput] = useState<string>("65000");
  const [priorPerksInput, setPriorPerksInput] = useState<string>("0");
  const [turnoverInput, setTurnoverInput] = useState<string>("50000000");
  const [perkType, setPerkType] = useState<PerkType>("DEALER_INCENTIVE_TRIP");
  const [isWhollyInKind, setIsWhollyInKind] = useState<boolean>(true);
  const [hasValidPan, setHasValidPan] = useState<boolean>(true);
  const [isIndividualDeductor, setIsIndividualDeductor] = useState<boolean>(false);

  const perkFairMarketValue = parseFloat(perkValueInput) || 0;
  const priorPerks = parseFloat(priorPerksInput) || 0;
  const turnover = parseFloat(turnoverInput) || 0;

  const result = calculateSection194rTds({
    perkType,
    perkFairMarketValue,
    priorPerksGivenInSameFy: priorPerks,
    isBenefitWhollyInKind: isWhollyInKind,
    hasRecipientValidPan: hasValidPan,
    deductorIsIndividualOrHuf: isIndividualDeductor,
    deductorPrecedingYearTurnover: turnover,
    isPrecedingTurnoverProfessional: false,
  });

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 321 • SEC 194R</Text>
        </View>
        <Text style={styles.headerSubtitle}>₹20k Threshold</Text>
      </View>

      <Text style={styles.title}>Business Perks & Incentive Trips TDS</Text>
      <Text style={styles.description}>
        10% TDS on benefits or perquisites arising from business or profession exceeding ₹20,000 per FY.
        First proviso mandates advance tax payment verification before releasing perks wholly in kind.
      </Text>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Perk Fair Market Value (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={perkValueInput}
            onChangeText={setPerkValueInput}
            placeholder="65000"
            placeholderTextColor="#64748b"
          />
        </View>

        <View style={styles.inputCol}>
          <Text style={styles.label}>Prior FY Perks to Payee (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={priorPerksInput}
            onChangeText={setPriorPerksInput}
            placeholder="0"
            placeholderTextColor="#64748b"
          />
        </View>
      </View>

      <View style={styles.perkSelectorRow}>
        <Text style={styles.label}>Perquisite Category</Text>
        <View style={styles.perkButtons}>
          <TouchableOpacity
            style={[styles.perkBtn, perkType === "DEALER_INCENTIVE_TRIP" && styles.perkBtnActive]}
            onPress={() => setPerkType("DEALER_INCENTIVE_TRIP")}
          >
            <Text
              style={[
                styles.perkBtnText,
                perkType === "DEALER_INCENTIVE_TRIP" && styles.perkBtnTextActive,
              ]}
            >
              Incentive Trip
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.perkBtn, perkType === "ELECTRONIC_GADGET_OR_VEHICLE" && styles.perkBtnActive]}
            onPress={() => setPerkType("ELECTRONIC_GADGET_OR_VEHICLE")}
          >
            <Text
              style={[
                styles.perkBtnText,
                perkType === "ELECTRONIC_GADGET_OR_VEHICLE" && styles.perkBtnTextActive,
              ]}
            >
              Gadget / Car
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.perkBtn, perkType === "REBATE_OR_COMMERCIAL_DISCOUNT" && styles.perkBtnActive]}
            onPress={() => setPerkType("REBATE_OR_COMMERCIAL_DISCOUNT")}
          >
            <Text
              style={[
                styles.perkBtnText,
                perkType === "REBATE_OR_COMMERCIAL_DISCOUNT" && styles.perkBtnTextActive,
              ]}
            >
              Trade Discount
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.switchRow}>
        <View style={styles.switchCol}>
          <Text style={styles.switchLabel}>Benefit Wholly in Kind?</Text>
          <Text style={styles.switchSublabel}>Requires Advance Tax Challan verification</Text>
        </View>
        <Switch
          value={isWhollyInKind}
          onValueChange={setIsWhollyInKind}
          trackColor={{ false: "#334155", true: "#f59e0b" }}
          thumbColor="#ffffff"
        />
      </View>

      <View style={styles.switchRow}>
        <View style={styles.switchCol}>
          <Text style={styles.switchLabel}>Valid PAN of Beneficiary Available?</Text>
          <Text style={styles.switchSublabel}>20% penal TDS if no PAN</Text>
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
            {result.isTdsApplicable ? `TDS REQUIRED @ ${result.tdsRatePercent}%` : "EXEMPT FROM SECTION 194R"}
          </Text>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>TDS Amount Deductible</Text>
            <Text style={[styles.statValue, { color: result.tdsAmount > 0 ? "#f87171" : "#10b981" }]}>
              ₹{result.tdsAmount.toLocaleString("en-IN")}
            </Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Cumulative FY Perks</Text>
            <Text style={[styles.statValue, { color: "#38bdf8" }]}>
              ₹{result.cumulativePerksInFy.toLocaleString("en-IN")}
            </Text>
          </View>
        </View>

        {result.advanceTaxChallanRequired ? (
          <View style={styles.challanBox}>
            <Text style={styles.challanTitle}>⚠️ FIRST PROVISO MANDATE</Text>
            <Text style={styles.challanText}>
              Perk is wholly in kind. Payor must obtain advance tax ITNS 280 challan receipt from payee before delivery.
            </Text>
          </View>
        ) : null}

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
    backgroundColor: "rgba(244, 63, 94, 0.15)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "rgba(244, 63, 94, 0.3)",
  },
  tagText: {
    color: "#fb7185",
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
  perkSelectorRow: {
    marginBottom: 14,
  },
  perkButtons: {
    flexDirection: "row",
    gap: 8,
    marginTop: 4,
  },
  perkBtn: {
    flex: 1,
    backgroundColor: "#0f172a",
    borderWidth: 1,
    borderColor: "#334155",
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: "center",
  },
  perkBtnActive: {
    borderColor: "#fb7185",
    backgroundColor: "rgba(244, 63, 94, 0.12)",
  },
  perkBtnText: {
    fontSize: 11,
    color: "#94a3b8",
    fontWeight: "600",
  },
  perkBtnTextActive: {
    color: "#fb7185",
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
  challanBox: {
    backgroundColor: "rgba(245, 158, 11, 0.15)",
    padding: 10,
    borderRadius: 8,
    marginBottom: 10,
  },
  challanTitle: {
    color: "#f59e0b",
    fontSize: 11,
    fontWeight: "700",
    marginBottom: 4,
  },
  challanText: {
    color: "#fde68a",
    fontSize: 12,
    lineHeight: 16,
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
