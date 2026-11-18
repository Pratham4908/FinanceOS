import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, Switch } from "react-native";
import { calculateSection80ggRentDeduction } from "@/lib/section80ggHraExemptionRules";

export function Section80ggHraExemptionCard() {
  const [atiInput, setAtiInput] = useState<string>("800000"); // 8L
  const [rentInput, setRentInput] = useState<string>("20000"); // 20k/mo
  const [monthsInput, setMonthsInput] = useState<string>("12");
  const [receivesHra, setReceivesHra] = useState<boolean>(false);
  const [ownsHomeAtWork, setOwnsHomeAtWork] = useState<boolean>(false);
  const [hasForm10Ba, setHasForm10Ba] = useState<boolean>(true);

  const adjustedTotalIncome = parseFloat(atiInput) || 0;
  const actualMonthlyRentPaid = parseFloat(rentInput) || 0;
  const monthsRentPaidInFy = parseInt(monthsInput, 10) || 12;

  const result = calculateSection80ggRentDeduction({
    isReceivingAnyHraFromEmployer: receivesHra,
    isSelfOrSpouseOrChildOwningHomeAtPlaceOfWork: ownsHomeAtWork,
    adjustedTotalIncome,
    actualMonthlyRentPaid,
    monthsRentPaidInFy,
    hasFurnishedForm10Ba: hasForm10Ba,
    marginalTaxBracketPercent: 30,
  });

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 363 • SEC 80GG</Text>
        </View>
        <Text style={styles.headerSubtitle}>Rent Paid Without HRA</Text>
      </View>

      <Text style={styles.title}>Sec 80GG Rent Paid Deduction &amp; Rule 11B Form 10BA Engine</Text>
      <Text style={styles.description}>
        Deduction for rent paid on residential accommodation for self-employed individuals and salaried employees
        not receiving House Rent Allowance (HRA). Evaluates the tripartite formula and real estate ownership negative covenants.
      </Text>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Adjusted Total Income (₹)</Text>
          <TextInput
            style={styles.input}
            value={atiInput}
            onChangeText={setAtiInput}
            keyboardType="numeric"
            placeholder="800000"
            placeholderTextColor="#64748B"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Monthly Rent Paid (₹)</Text>
          <TextInput
            style={styles.input}
            value={rentInput}
            onChangeText={setRentInput}
            keyboardType="numeric"
            placeholder="20000"
            placeholderTextColor="#64748B"
          />
        </View>
      </View>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Tenancy Period (Months)</Text>
          <TextInput
            style={styles.input}
            value={monthsInput}
            onChangeText={setMonthsInput}
            keyboardType="numeric"
            placeholder="12"
            placeholderTextColor="#64748B"
          />
        </View>
      </View>

      <View style={styles.switchRow}>
        <View style={styles.switchLabelContainer}>
          <Text style={styles.switchTitle}>Receiving HRA from Employer</Text>
          <Text style={styles.switchSubtitle}>If YES, Section 80GG is barred by statute</Text>
        </View>
        <Switch
          value={receivesHra}
          onValueChange={setReceivesHra}
          thumbColor={receivesHra ? "#F87171" : "#64748B"}
          trackColor={{ false: "#334155", true: "#EF4444" }}
        />
      </View>

      <View style={styles.switchRow}>
        <View style={styles.switchLabelContainer}>
          <Text style={styles.switchTitle}>Owns House at Place of Residence / Work</Text>
          <Text style={styles.switchSubtitle}>Self, spouse, minor child, or HUF</Text>
        </View>
        <Switch
          value={ownsHomeAtWork}
          onValueChange={setOwnsHomeAtWork}
          thumbColor={ownsHomeAtWork ? "#F87171" : "#64748B"}
          trackColor={{ false: "#334155", true: "#EF4444" }}
        />
      </View>

      <View style={styles.switchRow}>
        <View style={styles.switchLabelContainer}>
          <Text style={styles.switchTitle}>Rule 11B Form 10BA Filed</Text>
          <Text style={styles.switchSubtitle}>Mandatory statutory electronic declaration</Text>
        </View>
        <Switch
          value={hasForm10Ba}
          onValueChange={setHasForm10Ba}
          thumbColor={hasForm10Ba ? "#38BDF8" : "#64748B"}
          trackColor={{ false: "#334155", true: "#0284C7" }}
        />
      </View>

      {/* Tripartite Formula Breakdown */}
      <View style={styles.formulaBox}>
        <Text style={styles.formulaTitle}>TRIPARTITE STATUTORY LEAST-OF FORMULA</Text>
        <View style={styles.formulaRow}>
          <Text style={styles.formulaLabel}>(a) Statutory Cap (₹5,000/mo):</Text>
          <Text style={styles.formulaValue}>₹{Math.round(result.statutoryCapAt5000PerMonth).toLocaleString("en-IN")}</Text>
        </View>
        <View style={styles.formulaRow}>
          <Text style={styles.formulaLabel}>(b) 25% of Adjusted Total Income:</Text>
          <Text style={styles.formulaValue}>₹{Math.round(result.twentyFivePercentOfAti).toLocaleString("en-IN")}</Text>
        </View>
        <View style={styles.formulaRow}>
          <Text style={styles.formulaLabel}>(c) Rent Paid Excess over 10% ATI:</Text>
          <Text style={styles.formulaValue}>₹{Math.round(result.rentExcessOver10PercentAti).toLocaleString("en-IN")}</Text>
        </View>
      </View>

      {/* Result Metrics */}
      <View style={styles.metricsBox}>
        <View style={styles.metricRow}>
          <Text style={styles.metricLabel}>Approved Sec 80GG Deduction</Text>
          <Text style={[styles.metricValue, { color: result.approvedSection80ggDeduction > 0 ? "#34D399" : "#F87171" }]}>
            ₹{Math.round(result.approvedSection80ggDeduction).toLocaleString("en-IN")}
          </Text>
        </View>
        <View style={styles.metricRow}>
          <Text style={styles.metricLabel}>Binding Formula Constraint</Text>
          <Text style={[styles.metricValue, { color: "#38BDF8" }]}>
            {result.bindingFormulaConstraint}
          </Text>
        </View>
        <View style={[styles.metricRow, { borderBottomWidth: 0 }]}>
          <Text style={styles.metricLabel}>Annual Income Tax Saved (30% Bracket)</Text>
          <Text style={[styles.metricValue, { color: "#34D399" }]}>
            ₹{Math.round(result.annualTaxSaved).toLocaleString("en-IN")}
          </Text>
        </View>
      </View>

      {result.disqualificationReason && (
        <View style={styles.errorAlert}>
          <Text style={styles.errorText}>⚠ {result.disqualificationReason}</Text>
        </View>
      )}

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
    marginBottom: 10,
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
  switchRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#33415520",
  },
  switchLabelContainer: {
    flex: 1,
    paddingRight: 10,
  },
  switchTitle: {
    color: "#F8FAFC",
    fontSize: 13,
    fontWeight: "600",
  },
  switchSubtitle: {
    color: "#64748B",
    fontSize: 11,
    marginTop: 2,
  },
  formulaBox: {
    backgroundColor: "#0F172A",
    borderRadius: 12,
    padding: 12,
    marginTop: 14,
    borderWidth: 1,
    borderColor: "#334155",
  },
  formulaTitle: {
    color: "#94A3B8",
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  formulaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 4,
  },
  formulaLabel: {
    color: "#CBD5E1",
    fontSize: 12,
  },
  formulaValue: {
    color: "#F8FAFC",
    fontSize: 12,
    fontWeight: "600",
  },
  metricsBox: {
    backgroundColor: "#0F172A",
    borderRadius: 12,
    padding: 14,
    marginVertical: 12,
    borderWidth: 1,
    borderColor: "#334155",
  },
  metricRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#1E293B",
  },
  metricLabel: {
    color: "#94A3B8",
    fontSize: 12,
  },
  metricValue: {
    fontSize: 13,
    fontWeight: "700",
  },
  errorAlert: {
    backgroundColor: "#7F1D1D20",
    borderWidth: 1,
    borderColor: "#EF4444",
    borderRadius: 8,
    padding: 10,
    marginBottom: 10,
  },
  errorText: {
    color: "#FCA5A5",
    fontSize: 12,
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
