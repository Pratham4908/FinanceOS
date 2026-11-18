import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, Switch } from "react-native";
import { calculateNss87Exit, SECTION_194EE_THRESHOLD } from "@/lib/nss87Section80ccaRules";

export function Nss87Section80ccaCard() {
  const [principalInput, setPrincipalInput] = useState<string>("100000");
  const [interestInput, setInterestInput] = useState<string>("180000");
  const [isDepositorAlive, setIsDepositorAlive] = useState<boolean>(true);
  const [hasForm15, setHasForm15] = useState<boolean>(false);
  const [hasPan, setHasPan] = useState<boolean>(true);

  const principalAmountWithdrawn = parseFloat(principalInput) || 0;
  const accruedInterestWithdrawn = parseFloat(interestInput) || 0;

  const result = calculateNss87Exit({
    isOriginalDepositorAlive: isDepositorAlive,
    principalAmountWithdrawn,
    accruedInterestWithdrawn,
    hasFurnishedForm15Gor15H: hasForm15,
    hasValidPan: hasPan,
    depositorMarginalTaxRate: 0.3,
  });

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 329 • SEC 80CCA / 194EE</Text>
        </View>
        <Text style={styles.headerSubtitle}>Death Exemption Shield</Text>
      </View>

      <Text style={styles.title}>National Savings Scheme (NSS-87) Exit Engine</Text>
      <Text style={styles.description}>
        Lifetime withdrawals of NSS principal & accrued interest are 100% deemed taxable income with 20% Section 194EE TDS.
        Crucial statutory exemption: Entire payout to legal heirs/nominees upon depositor death is 100% TAX-FREE.
      </Text>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Principal Deposited (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={principalInput}
            onChangeText={setPrincipalInput}
            placeholder="100000"
            placeholderTextColor="#64748b"
          />
        </View>

        <View style={styles.inputCol}>
          <Text style={styles.label}>Accrued Interest (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={interestInput}
            onChangeText={setInterestInput}
            placeholder="180000"
            placeholderTextColor="#64748b"
          />
        </View>
      </View>

      <View style={styles.switchRow}>
        <View style={styles.switchCol}>
          <Text style={styles.switchLabel}>Original Depositor Alive?</Text>
          <Text style={styles.switchSublabel}>If false, 100% tax-free to legal heirs under Sec 80CCA(2)</Text>
        </View>
        <Switch
          value={isDepositorAlive}
          onValueChange={setIsDepositorAlive}
          trackColor={{ false: "#10b981", true: "#f59e0b" }}
          thumbColor="#ffffff"
        />
      </View>

      <View style={styles.switchRow}>
        <View style={styles.switchCol}>
          <Text style={styles.switchLabel}>Furnished Form 15G / 15H?</Text>
          <Text style={styles.switchSublabel}>Waives 20% Section 194EE TDS for senior citizens</Text>
        </View>
        <Switch
          value={hasForm15}
          onValueChange={setHasForm15}
          trackColor={{ false: "#334155", true: "#10b981" }}
          thumbColor="#ffffff"
        />
      </View>

      <View
        style={[
          styles.resultCard,
          result.isFullyTaxExemptOnDeath ? styles.exemptDeathBg : styles.taxableLifetimeBg,
        ]}
      >
        <View style={styles.resultHeader}>
          <Text style={styles.resultStatus}>
            {result.isFullyTaxExemptOnDeath
              ? "100% TAX-FREE DEATH BENEFIT (LEGAL HEIR IMMUNITY)"
              : result.isTdsApplicable
              ? `LIFETIME WITHDRAWAL (20% TDS DEDUCTED)`
              : "LIFETIME WITHDRAWAL (TDS WAIVED)"}
          </Text>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Gross Payout</Text>
            <Text style={[styles.statValue, { color: "#38bdf8" }]}>
              ₹{result.totalGrossPayout.toLocaleString("en-IN")}
            </Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>TDS Deducted (Sec 194EE)</Text>
            <Text style={[styles.statValue, { color: result.tdsDeducted > 0 ? "#f87171" : "#10b981" }]}>
              ₹{result.tdsDeducted.toLocaleString("en-IN")}
            </Text>
          </View>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Deemed Taxable Income</Text>
            <Text style={[styles.statValue, { color: result.deemedTaxableIncome > 0 ? "#f59e0b" : "#10b981" }]}>
              ₹{result.deemedTaxableIncome.toLocaleString("en-IN")}
            </Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Net Cash Disbursed</Text>
            <Text style={[styles.statValue, { color: "#10b981" }]}>
              ₹{result.netCashReceived.toLocaleString("en-IN")}
            </Text>
          </View>
        </View>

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
    backgroundColor: "rgba(56, 189, 248, 0.15)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "rgba(56, 189, 248, 0.3)",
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
  exemptDeathBg: {
    backgroundColor: "rgba(16, 185, 129, 0.08)",
    borderColor: "rgba(16, 185, 129, 0.3)",
  },
  taxableLifetimeBg: {
    backgroundColor: "rgba(245, 158, 11, 0.08)",
    borderColor: "rgba(245, 158, 11, 0.3)",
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
