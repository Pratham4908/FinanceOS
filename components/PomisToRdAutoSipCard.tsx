import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from "react-native";
import { calculatePomisToRdAutoSip } from "@/lib/pomisToRdAutoSipRules";

export function PomisToRdAutoSipCard() {
  const [depositInput, setDepositInput] = useState<string>("1500000"); // ₹15 Lakhs joint
  const [pomisRateInput, setPomisRateInput] = useState<string>("7.4");
  const [rdRateInput, setRdRateInput] = useState<string>("6.7");

  const pomisDepositAmount = parseFloat(depositInput) || 0;
  const pomisAnnualRatePercent = parseFloat(pomisRateInput) || 7.4;
  const rdAnnualRatePercent = parseFloat(rdRateInput) || 6.7;

  const result = calculatePomisToRdAutoSip({
    pomisDepositAmount,
    pomisAnnualRatePercent,
    rdAnnualRatePercent,
  });

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 345 • POMIS TO RD SIP</Text>
        </View>
        <Text style={styles.headerSubtitle}>Sovereign Wealth Velocity</Text>
      </View>

      <Text style={styles.title}>POMIS 7.4% to 5-Yr RD Auto-SIP Compounding Engine</Text>
      <Text style={styles.description}>
        Systematic automated sweep of 7.4% monthly POMIS interest into a 6.7% quarterly compounded 5-Year Post Office RD.
        Guarantees 100% principal protection while boosting composite annual yield to over 8.8% with zero equity risk.
      </Text>

      {/* Preset Quick Selectors */}
      <View style={styles.presetsRow}>
        <TouchableOpacity
          style={[styles.presetBtn, pomisDepositAmount === 900000 && styles.presetBtnActive]}
          onPress={() => setDepositInput("900000")}
        >
          <Text style={[styles.presetText, pomisDepositAmount === 900000 && styles.presetTextActive]}>
            ₹9 Lakhs (Single Cap)
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.presetBtn, pomisDepositAmount === 1500000 && styles.presetBtnActive]}
          onPress={() => setDepositInput("1500000")}
        >
          <Text style={[styles.presetText, pomisDepositAmount === 1500000 && styles.presetTextActive]}>
            ₹15 Lakhs (Joint Cap)
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.singleInputRow}>
        <Text style={styles.label}>POMIS Initial Deposit Principal (₹)</Text>
        <TextInput
          style={styles.input}
          keyboardType="numeric"
          value={depositInput}
          onChangeText={setDepositInput}
          placeholder="1500000"
          placeholderTextColor="#71717A"
        />
      </View>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>POMIS Interest Rate (%)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={pomisRateInput}
            onChangeText={setPomisRateInput}
            placeholder="7.4"
            placeholderTextColor="#71717A"
          />
        </View>

        <View style={styles.inputCol}>
          <Text style={styles.label}>RD Compounding Rate (%)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={rdRateInput}
            onChangeText={setRdRateInput}
            placeholder="6.7"
            placeholderTextColor="#71717A"
          />
        </View>
      </View>

      <View style={styles.kpiContainer}>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>Monthly Auto-SIP Sweep</Text>
          <Text style={styles.kpiValueGreen}>₹{result.monthlyInterestSipAmount.toLocaleString("en-IN")}</Text>
          <Text style={styles.kpiSub}>Auto-debited to 5-Yr RD</Text>
        </View>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>Effective Composite Yield</Text>
          <Text style={styles.kpiValueGreen}>{result.effectiveCompoundedAnnualYieldPercent}% p.a.</Text>
          <Text style={styles.kpiSub}>Vs 7.4% Simple Interest</Text>
        </View>
      </View>

      <View style={styles.kpiContainer}>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>RD Maturity Payout</Text>
          <Text style={styles.kpiValue}>₹{result.rdMaturityValueAt6_7Percent.toLocaleString("en-IN")}</Text>
          <Text style={styles.kpiSub}>Includes ₹{result.rdInterestEarnedFromCompounding.toLocaleString("en-IN")} Extra Interest</Text>
        </View>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>Total 5-Yr Corpus</Text>
          <Text style={styles.kpiValueGreen}>₹{result.totalCompositeCorpusAt5Years.toLocaleString("en-IN")}</Text>
          <Text style={styles.kpiSub}>₹{result.totalGainOverInitialPrincipal.toLocaleString("en-IN")} Total Gain</Text>
        </View>
      </View>

      <View style={styles.notesSection}>
        {result.notes.map((note: string, index: number) => (
          <Text key={index} style={styles.noteLine}>
            • {note}
          </Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#18181B",
    borderRadius: 16,
    padding: 20,
    marginVertical: 12,
    borderWidth: 1,
    borderColor: "#27272A",
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  tag: {
    backgroundColor: "rgba(16, 185, 129, 0.15)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(16, 185, 129, 0.3)",
  },
  tagText: {
    color: "#10B981",
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  headerSubtitle: {
    color: "#A1A1AA",
    fontSize: 12,
    fontWeight: "500",
  },
  title: {
    color: "#FAFAFA",
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 6,
  },
  description: {
    color: "#A1A1AA",
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 16,
  },
  presetsRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 12,
  },
  presetBtn: {
    flex: 1,
    backgroundColor: "#27272A",
    borderRadius: 8,
    paddingVertical: 8,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#3F3F46",
  },
  presetBtnActive: {
    backgroundColor: "rgba(16, 185, 129, 0.15)",
    borderColor: "#10B981",
  },
  presetText: {
    color: "#A1A1AA",
    fontSize: 12,
    fontWeight: "600",
  },
  presetTextActive: {
    color: "#10B981",
    fontWeight: "700",
  },
  inputsGrid: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 12,
  },
  inputCol: {
    flex: 1,
  },
  singleInputRow: {
    marginBottom: 12,
  },
  label: {
    color: "#D4D4D8",
    fontSize: 12,
    fontWeight: "600",
    marginBottom: 6,
  },
  input: {
    backgroundColor: "#27272A",
    borderRadius: 8,
    color: "#FAFAFA",
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 14,
    borderWidth: 1,
    borderColor: "#3F3F46",
  },
  kpiContainer: {
    flexDirection: "row",
    gap: 12,
    marginVertical: 6,
  },
  kpiBox: {
    flex: 1,
    backgroundColor: "#27272A",
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: "#3F3F46",
  },
  kpiLabel: {
    color: "#A1A1AA",
    fontSize: 11,
    fontWeight: "600",
    textTransform: "uppercase",
    marginBottom: 4,
  },
  kpiValue: {
    color: "#FAFAFA",
    fontSize: 17,
    fontWeight: "700",
    marginBottom: 2,
  },
  kpiValueGreen: {
    color: "#34D399",
    fontSize: 17,
    fontWeight: "700",
    marginBottom: 2,
  },
  kpiSub: {
    color: "#71717A",
    fontSize: 11,
  },
  notesSection: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: "#27272A",
  },
  noteLine: {
    color: "#9CA3AF",
    fontSize: 11,
    lineHeight: 16,
    marginVertical: 2,
  },
});
