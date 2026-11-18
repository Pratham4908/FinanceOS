import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, Switch, TouchableOpacity } from "react-native";
import {
  evaluateSsyMarriageClosure,
  SSY_MIN_MARRIAGE_AGE,
} from "@/lib/ssyMarriageClosureRules";

export function SsyMarriageClosureCard() {
  const [ageInput, setAgeInput] = useState<string>("20");
  const [corpusInput, setCorpusInput] = useState<string>("3200000");
  const [marriageDateInput, setMarriageDateInput] = useState<string>("2026-12-15");
  const [appDateInput, setAppDateInput] = useState<string>("2026-12-01");
  const [hasAgeProof, setHasAgeProof] = useState<boolean>(true);
  const [hasAffidavit, setHasAffidavit] = useState<boolean>(true);

  const age = parseInt(ageInput, 10) || 18;
  const corpus = parseFloat(corpusInput) || 0;

  const result = evaluateSsyMarriageClosure({
    girlChildAgeYears: age,
    accumulatedCorpusBalance: corpus,
    marriageDateIso: marriageDateInput,
    applicationDateIso: appDateInput,
    hasProofOfAge: hasAgeProof,
    hasMarriageAffidavit: hasAffidavit,
  });

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 308 • SSY RULE 13</Text>
        </View>
        <Text style={styles.headerSubtitle}>Marriage 100% Closure</Text>
      </View>

      <Text style={styles.title}>SSY Marriage Premature Closure &amp; Sec 10(11A)</Text>
      <Text style={styles.description}>
        Rule 13 allows 100% account payout for marriage after age 18. Application must be submitted
        between 1 month before and 3 months after marriage. Entire corpus is 100% tax-free!
      </Text>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Girl Child Age (≥18)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={ageInput}
            onChangeText={setAgeInput}
            placeholder="20"
            placeholderTextColor="#64748b"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Total Accumulated Corpus (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={corpusInput}
            onChangeText={setCorpusInput}
            placeholder="3200000"
            placeholderTextColor="#64748b"
          />
        </View>
      </View>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Marriage Date</Text>
          <TextInput
            style={styles.input}
            value={marriageDateInput}
            onChangeText={setMarriageDateInput}
            placeholder="YYYY-MM-DD"
            placeholderTextColor="#64748b"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Application Date</Text>
          <TextInput
            style={styles.input}
            value={appDateInput}
            onChangeText={setAppDateInput}
            placeholder="YYYY-MM-DD"
            placeholderTextColor="#64748b"
          />
        </View>
      </View>

      <View style={styles.toggleRow}>
        <Text style={styles.toggleLabel}>Age Proof (Confirming Age ≥ 18):</Text>
        <Switch
          value={hasAgeProof}
          onValueChange={setHasAgeProof}
          thumbColor={hasAgeProof ? "#34d399" : "#ef4444"}
        />
      </View>

      <View style={styles.toggleRow}>
        <Text style={styles.toggleLabel}>Marriage Affidavit Furnished:</Text>
        <Switch
          value={hasAffidavit}
          onValueChange={setHasAffidavit}
          thumbColor={hasAffidavit ? "#38bdf8" : "#ef4444"}
        />
      </View>

      <View style={styles.resultBox}>
        <View style={styles.resHeaderRow}>
          <Text style={styles.resHeaderTitle}>Closure Entitlement:</Text>
          <Text
            style={[
              styles.rateBadge,
              result.isMarriageClosurePermitted ? styles.badgeApproved : styles.badgeDenied,
            ]}
          >
            {result.isMarriageClosurePermitted ? "APPROVED (100% DISBURSED)" : "INELIGIBLE"}
          </Text>
        </View>

        <View style={styles.statRow}>
          <Text style={styles.statLabel}>Net Tax-Free Disbursal:</Text>
          <Text style={styles.valGreen}>
            ₹{result.totalMaturityProceedsDisbursed.toLocaleString("en-IN")}
          </Text>
        </View>

        <View style={[styles.statRow, styles.divider]}>
          <Text style={styles.statLabel}>Tax Status:</Text>
          <Text style={styles.valWhite}>{result.taxStatus}</Text>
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
        <View style={styles.summaryBox}>
          {result.operationalRequirements.map((req, idx) => (
            <Text key={idx} style={styles.summaryText}>
              ✓ {req}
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
    backgroundColor: "#701a75",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  tagText: {
    color: "#f472b6",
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
  valGreen: {
    fontSize: 13,
    color: "#4ade80",
    fontWeight: "700",
  },
  valWhite: {
    fontSize: 13,
    color: "#f8fafc",
    fontWeight: "700",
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
  summaryBox: {
    backgroundColor: "#064e3b",
    borderRadius: 8,
    padding: 8,
  },
  summaryText: {
    color: "#a7f3d0",
    fontSize: 11,
    lineHeight: 15,
    marginVertical: 1,
  },
});

