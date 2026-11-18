import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, Switch, TouchableOpacity } from "react-native";
import {
  evaluatePpfRule10PrematureClosure,
  PpfClosureGround,
  PPF_PREMATURE_LOCKIN_YEARS,
  PPF_PREMATURE_PENALTY_PERCENT,
} from "@/lib/ppfRule10PrematureClosureRules";

export function PpfRule10PrematureClosureCard() {
  const [yearsInput, setYearsInput] = useState<string>("6");
  const [balanceInput, setBalanceInput] = useState<string>("850000");
  const [interestInput, setInterestInput] = useState<string>("250000");
  const [ground, setGround] = useState<PpfClosureGround>("HIGHER_EDUCATION");
  const [hasDocs, setHasDocs] = useState<boolean>(true);

  const years = parseInt(yearsInput, 10) || 0;
  const balance = parseFloat(balanceInput) || 0;
  const interest = parseFloat(interestInput) || 0;

  const result = evaluatePpfRule10PrematureClosure({
    financialYearsCompleted: years,
    currentLedgerBalance: balance,
    totalHistoricalInterestCredited: interest,
    closureGround: ground,
    hasMandatorySupportingDocuments: hasDocs,
  });

  const groundsList: { label: string; code: PpfClosureGround }[] = [
    { label: "Higher Education", code: "HIGHER_EDUCATION" },
    { label: "Critical Illness", code: "SERIOUS_AILMENT" },
    { label: "NRI Residency", code: "CHANGE_OF_RESIDENCY" },
  ];

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 315 • PPF RULE 10</Text>
        </View>
        <Text style={styles.headerSubtitle}>5-Yr Lock-in &amp; 1% Penalty</Text>
      </View>

      <Text style={styles.title}>PPF Rule 10 Premature Closure Sentinel</Text>
      <Text style={styles.description}>
        Rule 10 allows early exit after 5 full FYs exclusively for higher education, life-threatening
        illness, or NRI residency. All past years recalculated at (Rate - 1.0%); net payout is 100% tax-free!
      </Text>

      <View style={styles.groundsRow}>
        {groundsList.map((g) => (
          <TouchableOpacity
            key={g.code}
            style={[styles.groundChip, ground === g.code && styles.groundChipActive]}
            onPress={() => setGround(g.code)}
          >
            <Text
              style={[
                styles.groundChipText,
                ground === g.code && styles.groundChipTextActive,
              ]}
            >
              {g.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Completed FYs (≥5)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={yearsInput}
            onChangeText={setYearsInput}
            placeholder="6"
            placeholderTextColor="#64748b"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Current Balance (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={balanceInput}
            onChangeText={setBalanceInput}
            placeholder="850000"
            placeholderTextColor="#64748b"
          />
        </View>
      </View>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Historical Interest Credited (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={interestInput}
            onChangeText={setInterestInput}
            placeholder="250000"
            placeholderTextColor="#64748b"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Supporting Proof Verified:</Text>
          <View style={styles.switchBox}>
            <Switch
              value={hasDocs}
              onValueChange={setHasDocs}
              thumbColor={hasDocs ? "#34d399" : "#ef4444"}
            />
          </View>
        </View>
      </View>

      <View style={styles.resultBox}>
        <View style={styles.resHeaderRow}>
          <Text style={styles.resHeaderTitle}>Premature Closure Verdict:</Text>
          <Text
            style={[
              styles.rateBadge,
              result.isPrematureClosurePermitted ? styles.badgeApproved : styles.badgeDenied,
            ]}
          >
            {result.isPrematureClosurePermitted
              ? "APPROVED FOR EARLY CLOSURE"
              : "INELIGIBLE"}
          </Text>
        </View>

        <View style={styles.statRow}>
          <Text style={styles.statLabel}>1% Penalty Recovered (Rule 10(2)):</Text>
          <Text style={styles.valRed}>
            - ₹{result.totalInterestPenaltyRecovered.toLocaleString("en-IN")}
          </Text>
        </View>

        <View style={styles.statRow}>
          <Text style={styles.statLabel}>Net Final Payout to Bank:</Text>
          <Text style={styles.valGreen}>
            ₹{result.netDisbursementPayout.toLocaleString("en-IN")}
          </Text>
        </View>

        <View style={[styles.statRow, styles.divider]}>
          <Text style={styles.statLabel}>Tax Status:</Text>
          <Text style={styles.valWhite}>Section 10(11) 100% Tax-Free (EEE Status)</Text>
        </View>
      </View>

      {result.disqualificationReasons.length > 0 ? (
        <View style={styles.errorBox}>
          {result.disqualificationReasons.map((reason, idx) => (
            <Text key={idx} style={styles.errorText}>
              ⚠️ {reason}
            </Text>
          ))}
        </View>
      ) : (
        <View style={styles.procedureBox}>
          {result.regulatoryProcedure.map((item, idx) => (
            <Text key={idx} style={styles.procedureText}>
              ✓ {item}
            </Text>
          ))}
        </View>
      )}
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
    backgroundColor: "#166534",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  tagText: {
    color: "#86efac",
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
  groundsRow: {
    flexDirection: "row",
    gap: 6,
    marginBottom: 10,
  },
  groundChip: {
    flex: 1,
    backgroundColor: "#1e293b",
    paddingVertical: 6,
    borderRadius: 8,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#334155",
  },
  groundChipActive: {
    backgroundColor: "#15803d",
    borderColor: "#4ade80",
  },
  groundChipText: {
    fontSize: 11,
    color: "#94a3b8",
    fontWeight: "700",
  },
  groundChipTextActive: {
    color: "#ffffff",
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
  switchBox: {
    height: 38,
    justifyContent: "center",
    alignItems: "flex-start",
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
  badgeApproved: {
    backgroundColor: "#065f46",
    color: "#6ee7b7",
  },
  badgeDenied: {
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
  valWhite: {
    fontSize: 12,
    color: "#f8fafc",
    fontWeight: "600",
  },
  errorBox: {
    backgroundColor: "#7f1d1d",
    borderRadius: 8,
    padding: 8,
  },
  errorText: {
    color: "#fca5a5",
    fontSize: 11,
    lineHeight: 15,
    marginVertical: 1,
  },
  procedureBox: {
    backgroundColor: "#064e3b",
    borderRadius: 8,
    padding: 8,
  },
  procedureText: {
    color: "#a7f3d0",
    fontSize: 11,
    lineHeight: 15,
    marginVertical: 1,
  },
});

