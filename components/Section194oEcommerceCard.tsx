import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, Switch, TouchableOpacity } from "react-native";
import {
  calculateSection194oTds,
  ParticipantEntityType,
  INDIVIDUAL_HUF_194O_THRESHOLD,
} from "@/lib/section194oEcommerceRules";

export function Section194oEcommerceCard() {
  const [salesInput, setSalesInput] = useState<string>("350000");
  const [priorSalesInput, setPriorSalesInput] = useState<string>("500000");
  const [participantType, setParticipantType] = useState<ParticipantEntityType>("INDIVIDUAL_OR_HUF");
  const [hasPan, setHasPan] = useState<boolean>(true);
  const [isPostOct2024, setIsPostOct2024] = useState<boolean>(true);

  const grossSalesFacilitated = parseFloat(salesInput) || 0;
  const priorSalesInSameFy = parseFloat(priorSalesInput) || 0;

  const result = calculateSection194oTds({
    participantType,
    grossSalesFacilitated,
    priorSalesInSameFy,
    hasValidPanOrAadhaar: hasPan,
    transactionDateIsOnOrAfterOct1_2024: isPostOct2024,
  });

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 327 • SEC 194-O</Text>
        </View>
        <Text style={styles.headerSubtitle}>Budget 2024 (0.1% Rate)</Text>
      </View>

      <Text style={styles.title}>E-Commerce Marketplace TDS Engine</Text>
      <Text style={styles.description}>
        TDS deducted by e-commerce operators on sales facilitated for digital sellers. Budget 2024 slashed the rate
        from 1% to 0.1% effective October 1, 2024. ₹5 Lakh exemption for Individual/HUF sellers.
      </Text>

      <View style={styles.typeSelectorRow}>
        <Text style={styles.label}>Seller Entity Type</Text>
        <View style={styles.typeButtons}>
          <TouchableOpacity
            style={[styles.typeBtn, participantType === "INDIVIDUAL_OR_HUF" && styles.typeBtnActive]}
            onPress={() => setParticipantType("INDIVIDUAL_OR_HUF")}
          >
            <Text
              style={[
                styles.typeBtnText,
                participantType === "INDIVIDUAL_OR_HUF" && styles.typeBtnTextActive,
              ]}
            >
              Individual / HUF (₹5L)
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.typeBtn, participantType === "PRIVATE_LIMITED_COMPANY" && styles.typeBtnActive]}
            onPress={() => setParticipantType("PRIVATE_LIMITED_COMPANY")}
          >
            <Text
              style={[
                styles.typeBtnText,
                participantType === "PRIVATE_LIMITED_COMPANY" && styles.typeBtnTextActive,
              ]}
            >
              Corporate Seller (₹0)
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Current Gross Sale (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={salesInput}
            onChangeText={setSalesInput}
            placeholder="350000"
            placeholderTextColor="#64748b"
          />
        </View>

        <View style={styles.inputCol}>
          <Text style={styles.label}>Prior Sales in FY (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={priorSalesInput}
            onChangeText={setPriorSalesInput}
            placeholder="500000"
            placeholderTextColor="#64748b"
          />
        </View>
      </View>

      <View style={styles.switchRow}>
        <View style={styles.switchCol}>
          <Text style={styles.switchLabel}>Date on or after 1 Oct 2024?</Text>
          <Text style={styles.switchSublabel}>Budget 2024 rate cut: 0.1% vs 1.0%</Text>
        </View>
        <Switch
          value={isPostOct2024}
          onValueChange={setIsPostOct2024}
          trackColor={{ false: "#334155", true: "#0ea5e9" }}
          thumbColor="#ffffff"
        />
      </View>

      <View style={styles.switchRow}>
        <View style={styles.switchCol}>
          <Text style={styles.switchLabel}>Seller PAN / Aadhaar Verified?</Text>
          <Text style={styles.switchSublabel}>Section 206AA penal 5% rate if missing</Text>
        </View>
        <Switch
          value={hasPan}
          onValueChange={setHasPan}
          trackColor={{ false: "#334155", true: "#10b981" }}
          thumbColor="#ffffff"
        />
      </View>

      <View style={[styles.resultCard, result.isTdsApplicable ? styles.tdsActiveBg : styles.tdsExemptBg]}>
        <View style={styles.resultHeader}>
          <Text style={styles.resultStatus}>
            {result.isTdsApplicable ? `TDS APPLICABLE @ ${result.tdsRatePercent}%` : "EXEMPT UNDER SECTION 194-O(2)"}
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
            <Text style={styles.statLabel}>Net Payout to Seller</Text>
            <Text style={[styles.statValue, { color: "#38bdf8" }]}>
              ₹{result.netPayoutToSeller.toLocaleString("en-IN")}
            </Text>
          </View>
        </View>

        {result.exemptionGround ? (
          <View style={styles.exemptGroundBox}>
            <Text style={styles.exemptGroundText}>{result.exemptionGround}</Text>
          </View>
        ) : null}

        <View style={styles.notesContainer}>
          <Text style={[styles.noteItem, { fontWeight: "700", color: "#38bdf8" }]}>
            {result.overridingExemptionNotice}
          </Text>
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
    backgroundColor: "rgba(14, 165, 233, 0.15)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "rgba(14, 165, 233, 0.3)",
  },
  tagText: {
    color: "#38bdf8",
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
    borderColor: "#38bdf8",
    backgroundColor: "rgba(14, 165, 233, 0.12)",
  },
  typeBtnText: {
    fontSize: 11,
    color: "#94a3b8",
    fontWeight: "600",
  },
  typeBtnTextActive: {
    color: "#38bdf8",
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
