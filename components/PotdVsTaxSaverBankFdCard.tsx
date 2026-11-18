import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, Switch } from "react-native";
import { calculatePotdVsBankFdComparison } from "@/lib/potdVsTaxSaverBankFdRules";

export function PotdVsTaxSaverBankFdCard() {
  const [principalInput, setPrincipalInput] = useState<string>("150000");
  const [potdRateInput, setPotdRateInput] = useState<string>("7.5");
  const [bankRateInput, setBankRateInput] = useState<string>("6.8");
  const [ageInput, setAgeInput] = useState<string>("62");
  const [taxRateInput, setTaxRateInput] = useState<string>("30");

  const depositPrincipal = parseFloat(principalInput) || 0;
  const potdAnnualRatePercent = parseFloat(potdRateInput) || 7.5;
  const bankFdAnnualRatePercent = parseFloat(bankRateInput) || 6.8;
  const taxpayerAge = parseInt(ageInput, 10) || 60;
  const taxpayerMarginalTaxRatePercent = parseFloat(taxRateInput) || 30;

  const result = calculatePotdVsBankFdComparison({
    depositPrincipal,
    potdAnnualRatePercent,
    bankFdAnnualRatePercent,
    taxpayerAge,
    taxpayerMarginalTaxRatePercent,
  });

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 360 • SEC 80C</Text>
        </View>
        <Text style={styles.headerSubtitle}>POTD vs Bank Tax Saver FD</Text>
      </View>

      <Text style={styles.title}>Post Office 5-Yr TD vs Bank Tax Saver FD Sovereign Matrix</Text>
      <Text style={styles.description}>
        Comparative arbitrage engine evaluating Section 80C(2)(xxi) 5-Year POTD against Bank Fixed Deposit Scheme, 2006.
        Analyzes 100% sovereign guarantee vs DICGC ₹5L insurance cap, quarterly compounding, and Senior Section 80TTB tax shield.
      </Text>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Deposit Principal (₹)</Text>
          <TextInput
            style={styles.input}
            value={principalInput}
            onChangeText={setPrincipalInput}
            keyboardType="numeric"
            placeholder="150000"
            placeholderTextColor="#64748B"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Taxpayer Age (Yrs)</Text>
          <TextInput
            style={styles.input}
            value={ageInput}
            onChangeText={setAgeInput}
            keyboardType="numeric"
            placeholder="62"
            placeholderTextColor="#64748B"
          />
        </View>
      </View>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>POTD Rate (%)</Text>
          <TextInput
            style={styles.input}
            value={potdRateInput}
            onChangeText={setPotdRateInput}
            keyboardType="numeric"
            placeholder="7.5"
            placeholderTextColor="#64748B"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Bank FD Rate (%)</Text>
          <TextInput
            style={styles.input}
            value={bankRateInput}
            onChangeText={setBankRateInput}
            keyboardType="numeric"
            placeholder="6.8"
            placeholderTextColor="#64748B"
          />
        </View>
      </View>

      {/* Comparison Grid */}
      <View style={styles.matrixContainer}>
        <View style={[styles.matrixBox, styles.potdBox]}>
          <Text style={styles.matrixBadge}>5-YEAR POTD (POST OFFICE)</Text>
          <Text style={styles.matrixCorpus}>
            ₹{Math.round(result.potdTotalMaturityCorpus).toLocaleString("en-IN")}
          </Text>
          <Text style={styles.matrixSub}>Maturity Corpus (5 Yrs)</Text>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>5-Yr Interest:</Text>
            <Text style={styles.detailValue}>₹{Math.round(result.potdTotal5YearInterest).toLocaleString("en-IN")}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Annual Payout:</Text>
            <Text style={styles.detailValue}>₹{Math.round(result.potdAnnualInterestPayout).toLocaleString("en-IN")}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Sovereign Guarantee:</Text>
            <Text style={[styles.detailValue, { color: "#34D399" }]}>100% GoI Backed</Text>
          </View>
        </View>

        <View style={[styles.matrixBox, styles.bankBox]}>
          <Text style={styles.matrixBadge}>5-YEAR BANK TAX SAVER FD</Text>
          <Text style={styles.matrixCorpus}>
            ₹{Math.round(result.bankFdTotalMaturityCorpus).toLocaleString("en-IN")}
          </Text>
          <Text style={styles.matrixSub}>Maturity Corpus (5 Yrs)</Text>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>5-Yr Interest:</Text>
            <Text style={styles.detailValue}>₹{Math.round(result.bankFdTotal5YearInterest).toLocaleString("en-IN")}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>DICGC Insurance:</Text>
            <Text style={styles.detailValue}>Capped at ₹5,00,000</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Risk Exposure &gt; ₹5L:</Text>
            <Text style={[styles.detailValue, { color: result.bankFdDicgcRiskExposureAbove5Lakhs > 0 ? "#F87171" : "#94A3B8" }]}>
              ₹{Math.round(result.bankFdDicgcRiskExposureAbove5Lakhs).toLocaleString("en-IN")}
            </Text>
          </View>
        </View>
      </View>

      {/* Advantage and Statutory Deductions */}
      <View style={styles.statSummary}>
        <View style={styles.statCard}>
          <Text style={styles.statLabel}>POTD Outperformance Gain</Text>
          <Text style={[styles.statValue, { color: "#34D399" }]}>
            +₹{Math.round(result.potdTotalGainAdvantageOverBankFd).toLocaleString("en-IN")}
          </Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statLabel}>Sec 80C Tax Saved (30%)</Text>
          <Text style={styles.statValue}>
            ₹{Math.round(result.taxSavedUnder80C).toLocaleString("en-IN")}
          </Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statLabel}>Sec 80TTB Senior Exemption</Text>
          <Text style={[styles.statValue, { color: result.isSeniorCitizenEligibleFor80Ttb ? "#38BDF8" : "#94A3B8" }]}>
            ₹{Math.round(result.section80TtbDeductionAllowed).toLocaleString("en-IN")}
          </Text>
        </View>
      </View>

      {result.notes.map((note: string, idx: number) => (
        <View key={idx} style={styles.noteItem}>
          <Text style={styles.noteBullet}>•</Text>
          <Text style={styles.noteText}>{note}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#1E293B",
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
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
    backgroundColor: "#065F46",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  tagText: {
    color: "#34D399",
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  headerSubtitle: {
    color: "#94A3B8",
    fontSize: 12,
    fontWeight: "500",
  },
  title: {
    color: "#F8FAFC",
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 6,
  },
  description: {
    color: "#94A3B8",
    fontSize: 13,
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
    color: "#CBD5E1",
    fontSize: 12,
    fontWeight: "600",
    marginBottom: 6,
  },
  input: {
    backgroundColor: "#0F172A",
    borderWidth: 1,
    borderColor: "#334155",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: "#F8FAFC",
    fontSize: 14,
  },
  matrixContainer: {
    gap: 12,
    marginVertical: 12,
  },
  matrixBox: {
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
  },
  potdBox: {
    backgroundColor: "#064E3B20",
    borderColor: "#059669",
  },
  bankBox: {
    backgroundColor: "#1E1B4B20",
    borderColor: "#4F46E5",
  },
  matrixBadge: {
    color: "#94A3B8",
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  matrixCorpus: {
    color: "#F8FAFC",
    fontSize: 22,
    fontWeight: "800",
  },
  matrixSub: {
    color: "#64748B",
    fontSize: 11,
    marginBottom: 10,
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 4,
  },
  detailLabel: {
    color: "#94A3B8",
    fontSize: 12,
  },
  detailValue: {
    color: "#F1F5F9",
    fontSize: 12,
    fontWeight: "600",
  },
  statSummary: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 12,
  },
  statCard: {
    flex: 1,
    backgroundColor: "#0F172A",
    borderRadius: 8,
    padding: 10,
    borderWidth: 1,
    borderColor: "#334155",
  },
  statLabel: {
    color: "#64748B",
    fontSize: 10,
    fontWeight: "600",
    marginBottom: 4,
  },
  statValue: {
    color: "#F8FAFC",
    fontSize: 14,
    fontWeight: "700",
  },
  noteItem: {
    flexDirection: "row",
    marginTop: 6,
    alignItems: "flex-start",
  },
  noteBullet: {
    color: "#38BDF8",
    fontSize: 14,
    marginRight: 6,
    lineHeight: 18,
  },
  noteText: {
    color: "#94A3B8",
    fontSize: 12,
    lineHeight: 18,
    flex: 1,
  },
});
