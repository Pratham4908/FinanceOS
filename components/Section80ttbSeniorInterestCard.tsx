import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, Switch } from "react-native";
import { calculateSection80ttbOr80tta } from "@/lib/section80ttbSeniorInterestRules";

export function Section80ttbSeniorInterestCard() {
  const [ageInput, setAgeInput] = useState<string>("66");
  const [bankSavingsInput, setBankSavingsInput] = useState<string>("12000");
  const [bankFdInput, setBankFdInput] = useState<string>("38000");
  const [postOfficeInput, setPostOfficeInput] = useState<string>("15000");
  const [nbfcInput, setNbfcInput] = useState<string>("0");
  const [isResident, setIsResident] = useState<boolean>(true);

  const age = parseInt(ageInput, 10) || 60;
  const bankSavingsInterest = parseFloat(bankSavingsInput) || 0;
  const bankFdRdInterest = parseFloat(bankFdInput) || 0;
  const postOfficeInterest = parseFloat(postOfficeInput) || 0;
  const corporateNbfcInterest = parseFloat(nbfcInput) || 0;

  const result = calculateSection80ttbOr80tta({
    ageYears: age,
    isResident,
    breakdown: {
      bankSavingsInterest,
      bankFdRdInterest,
      coopBankInterest: 0,
      postOfficeInterest,
      corporateNbfcInterest,
    },
    taxSlabRate: 0.3,
  });

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 318 • SEC 80TTB</Text>
        </View>
        <Text style={styles.headerSubtitle}>₹50,000 Interest Shelter</Text>
      </View>

      <Text style={styles.title}>Senior Citizen ₹50k Interest Income Shield</Text>
      <Text style={styles.description}>
        Resident senior citizens (age 60+) receive up to ₹50,000 statutory deduction under Section 80TTB
        covering bank savings, fixed deposits, recurring deposits, and post office schemes (SCSS/POMIS).
      </Text>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Taxpayer Age</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={ageInput}
            onChangeText={setAgeInput}
            placeholder="66"
            placeholderTextColor="#64748b"
          />
        </View>

        <View style={styles.inputCol}>
          <Text style={styles.label}>Bank Savings Interest (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={bankSavingsInput}
            onChangeText={setBankSavingsInput}
            placeholder="12000"
            placeholderTextColor="#64748b"
          />
        </View>
      </View>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Bank Term/FD Interest (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={bankFdInput}
            onChangeText={setBankFdInput}
            placeholder="38000"
            placeholderTextColor="#64748b"
          />
        </View>

        <View style={styles.inputCol}>
          <Text style={styles.label}>Post Office Interest (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={postOfficeInput}
            onChangeText={setPostOfficeInput}
            placeholder="15000"
            placeholderTextColor="#64748b"
          />
        </View>
      </View>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>NBFC / Corporate FD Interest (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={nbfcInput}
            onChangeText={setNbfcInput}
            placeholder="0"
            placeholderTextColor="#64748b"
          />
        </View>
      </View>

      <View style={styles.switchRow}>
        <View style={styles.switchCol}>
          <Text style={styles.switchLabel}>Indian Resident Taxpayer?</Text>
          <Text style={styles.switchSublabel}>NRIs evaluated under Section 80TTA</Text>
        </View>
        <Switch
          value={isResident}
          onValueChange={setIsResident}
          trackColor={{ false: "#334155", true: "#10b981" }}
          thumbColor="#ffffff"
        />
      </View>

      <View style={[styles.resultCard, styles.shelterBg]}>
        <View style={styles.resultHeader}>
          <Text style={styles.resultStatus}>
            {result.sectionApplied === "80TTB"
              ? "SECTION 80TTB APPLIED (SENIOR CITIZEN)"
              : "SECTION 80TTA APPLIED (NON-SENIOR)"}
          </Text>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Deductible Under {result.sectionApplied}</Text>
            <Text style={[styles.statValue, { color: "#10b981" }]}>
              ₹{result.deductibleAmount.toLocaleString("en-IN")}
            </Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Taxable Interest Left</Text>
            <Text style={[styles.statValue, { color: result.taxableInterestRemaining > 0 ? "#f59e0b" : "#38bdf8" }]}>
              ₹{result.taxableInterestRemaining.toLocaleString("en-IN")}
            </Text>
          </View>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Estimated Tax Saved</Text>
            <Text style={[styles.statValue, { color: "#38bdf8" }]}>
              ₹{result.taxSaved.toLocaleString("en-IN")}
            </Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Bank 194A TDS Threshold</Text>
            <Text style={[styles.statValue, { color: "#e2e8f0" }]}>
              ₹{result.tdsThreshold194a.toLocaleString("en-IN")}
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
  shelterBg: {
    backgroundColor: "rgba(56, 189, 248, 0.08)",
    borderColor: "rgba(56, 189, 248, 0.3)",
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
