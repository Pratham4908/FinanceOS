import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, Switch } from "react-native";
import { calculateSection194icJdaTds } from "@/lib/section194icJdaTdsRules";

export function Section194icJdaTdsCard() {
  const [monetaryInput, setMonetaryInput] = useState<string>("2000000");
  const [inKindInput, setInKindInput] = useState<string>("25000000");
  const [isJdaRegistered, setIsJdaRegistered] = useState<boolean>(true);
  const [isIndividualHuf, setIsIndividualHuf] = useState<boolean>(true);
  const [hasPan, setHasPan] = useState<boolean>(true);
  const [hasCompletionCert, setHasCompletionCert] = useState<boolean>(false);

  const monetaryConsiderationPaid = parseFloat(monetaryInput) || 0;
  const inKindFlatsEstimatedValue = parseFloat(inKindInput) || 0;

  const result = calculateSection194icJdaTds({
    isRegisteredSpecifiedAgreementUnder45_5A: isJdaRegistered,
    isLandownerIndividualOrHuf: isIndividualHuf,
    monetaryConsiderationPaid,
    inKindFlatsEstimatedValue,
    hasLandownerValidPan: hasPan,
    hasCompletionCertificateBeenIssued: hasCompletionCert,
  });

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 333 • SEC 194-IC & 45(5A)</Text>
        </View>
        <Text style={styles.headerSubtitle}>10% JDA Advance TDS</Text>
      </View>

      <Text style={styles.title}>Joint Development Agreement (JDA) TDS Sentinel</Text>
      <Text style={styles.description}>
        10% TDS on monetary consideration paid to Individual/HUF landowners under registered Joint Development Agreements.
        Zero minimum threshold (applies to all advances). Built-up flats received in kind are strictly exempt from TDS.
      </Text>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Monetary Advance Paid (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={monetaryInput}
            onChangeText={setMonetaryInput}
            placeholder="2000000"
            placeholderTextColor="#64748b"
          />
        </View>

        <View style={styles.inputCol}>
          <Text style={styles.label}>In-Kind Flats Value (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={inKindInput}
            onChangeText={setInKindInput}
            placeholder="25000000"
            placeholderTextColor="#64748b"
          />
        </View>
      </View>

      <View style={styles.switchRow}>
        <View style={styles.switchCol}>
          <Text style={styles.switchLabel}>Registered JDA under Section 45(5A)?</Text>
          <Text style={styles.switchSublabel}>Statutory specified agreement prerequisite</Text>
        </View>
        <Switch
          value={isJdaRegistered}
          onValueChange={setIsJdaRegistered}
          trackColor={{ false: "#334155", true: "#10b981" }}
          thumbColor="#ffffff"
        />
      </View>

      <View style={styles.switchRow}>
        <View style={styles.switchCol}>
          <Text style={styles.switchLabel}>Completion Certificate (CC) Issued?</Text>
          <Text style={styles.switchSublabel}>Governs capital gains taxability timing</Text>
        </View>
        <Switch
          value={hasCompletionCert}
          onValueChange={setHasCompletionCert}
          trackColor={{ false: "#334155", true: "#38bdf8" }}
          thumbColor="#ffffff"
        />
      </View>

      <View style={styles.switchRow}>
        <View style={styles.switchCol}>
          <Text style={styles.switchLabel}>Landowner Furnished Valid PAN?</Text>
          <Text style={styles.switchSublabel}>20% penal TDS if PAN missing</Text>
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
            {result.isTdsApplicable ? `TDS APPLICABLE @ ${result.tdsRatePercent}%` : "EXEMPT FROM SECTION 194-IC"}
          </Text>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>TDS Deducted (10%)</Text>
            <Text style={[styles.statValue, { color: result.tdsAmount > 0 ? "#f87171" : "#10b981" }]}>
              ₹{result.tdsAmount.toLocaleString("en-IN")}
            </Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Net Advance to Landowner</Text>
            <Text style={[styles.statValue, { color: "#38bdf8" }]}>
              ₹{result.netMonetaryPayoutToLandowner.toLocaleString("en-IN")}
            </Text>
          </View>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>In-Kind Flats Value (TDS-Free)</Text>
            <Text style={[styles.statValue, { color: "#10b981" }]}>
              ₹{result.inKindConsiderationExemptFromTds.toLocaleString("en-IN")}
            </Text>
          </View>
        </View>

        <View style={styles.timingBox}>
          <Text style={styles.timingTitle}>Capital Gains Timing:</Text>
          <Text style={styles.timingText}>{result.capitalGainTaxabilityYear}</Text>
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
  timingBox: {
    backgroundColor: "rgba(56, 189, 248, 0.12)",
    padding: 10,
    borderRadius: 8,
    marginBottom: 10,
  },
  timingTitle: {
    color: "#38bdf8",
    fontSize: 11,
    fontWeight: "700",
    marginBottom: 2,
  },
  timingText: {
    color: "#e0f2fe",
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
