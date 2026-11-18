import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, Switch, TouchableOpacity } from "react-native";
import {
  calculateSection80pTaxRelief,
  CooperativeCategory,
} from "@/lib/section80pCooperativeTaxReliefRules";

export function Section80pCooperativeTaxReliefCard() {
  const [category, setCategory] = useState<CooperativeCategory>("PRIMARY_AGRI_CREDIT_SOCIETY_PACS");
  const [isRegistered, setIsRegistered] = useState<boolean>(true);
  const [priorityProfitsInput, setPriorityProfitsInput] = useState<string>("2500000"); // 25L
  const [interCoopInput, setInterCoopInput] = useState<string>("500000"); // 5L
  const [otherProfitsInput, setOtherProfitsInput] = useState<string>("100000"); // 1L

  const memberPriorityBusinessProfits = parseFloat(priorityProfitsInput) || 0;
  const interCooperativeInterestAndDividends = parseFloat(interCoopInput) || 0;
  const otherNonPriorityBusinessProfits = parseFloat(otherProfitsInput) || 0;

  const result = calculateSection80pTaxRelief({
    cooperativeCategory: category,
    isRegisteredCooperativeSociety: isRegistered,
    memberPriorityBusinessProfits,
    interCooperativeInterestAndDividends,
    otherNonPriorityBusinessProfits,
    corporateTaxRatePercent: 22,
  });

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 362 • SEC 80P</Text>
        </View>
        <Text style={styles.headerSubtitle}>Co-Operative Societies Relief</Text>
      </View>

      <Text style={styles.title}>Sec 80P Co-Operative Societies 100% Tax Relief Engine</Text>
      <Text style={styles.description}>
        Comprehensive statutory deduction framework under Section 80P and landmark Supreme Court jurisprudence
        (Mavilayi Service Co-op Bank). Evaluates member credit priority profits, Section 80P(2)(d) inter-cooperative inflows,
        and Section 80P(4) commercial banking exclusion.
      </Text>

      {/* Category Selection */}
      <Text style={styles.sectionLabel}>COOPERATIVE SOCIETY TYPE</Text>
      <View style={styles.categoryRow}>
        <TouchableOpacity
          style={[styles.catBtn, category === "PRIMARY_AGRI_CREDIT_SOCIETY_PACS" && styles.catBtnActive]}
          onPress={() => setCategory("PRIMARY_AGRI_CREDIT_SOCIETY_PACS")}
        >
          <Text style={[styles.catBtnText, category === "PRIMARY_AGRI_CREDIT_SOCIETY_PACS" && styles.catBtnTextActive]}>
            PACS / Credit
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.catBtn, category === "AGRI_MARKETING_OR_INPUTS_COOPERATIVE" && styles.catBtnActive]}
          onPress={() => setCategory("AGRI_MARKETING_OR_INPUTS_COOPERATIVE")}
        >
          <Text style={[styles.catBtnText, category === "AGRI_MARKETING_OR_INPUTS_COOPERATIVE" && styles.catBtnTextActive]}>
            Agri Market
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.catBtn, category === "CONSUMER_COOPERATIVE_SOCIETY" && styles.catBtnActive]}
          onPress={() => setCategory("CONSUMER_COOPERATIVE_SOCIETY")}
        >
          <Text style={[styles.catBtnText, category === "CONSUMER_COOPERATIVE_SOCIETY" && styles.catBtnTextActive]}>
            Consumer
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.catBtn, category === "COMMERCIAL_URBAN_COOPERATIVE_BANK" && styles.catBtnActive]}
          onPress={() => setCategory("COMMERCIAL_URBAN_COOPERATIVE_BANK")}
        >
          <Text style={[styles.catBtnText, category === "COMMERCIAL_URBAN_COOPERATIVE_BANK" && styles.catBtnTextActive]}>
            Urban Bank
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Member Priority Profit (₹)</Text>
          <TextInput
            style={styles.input}
            value={priorityProfitsInput}
            onChangeText={setPriorityProfitsInput}
            keyboardType="numeric"
            placeholder="2500000"
            placeholderTextColor="#64748B"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Inter-Coop Inflows (₹)</Text>
          <TextInput
            style={styles.input}
            value={interCoopInput}
            onChangeText={setInterCoopInput}
            keyboardType="numeric"
            placeholder="500000"
            placeholderTextColor="#64748B"
          />
        </View>
      </View>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Other Commercial Profit (₹)</Text>
          <TextInput
            style={styles.input}
            value={otherProfitsInput}
            onChangeText={setOtherProfitsInput}
            keyboardType="numeric"
            placeholder="100000"
            placeholderTextColor="#64748B"
          />
        </View>
      </View>

      <View style={styles.switchRow}>
        <View style={styles.switchLabelContainer}>
          <Text style={styles.switchTitle}>Registered Co-Operative Society</Text>
          <Text style={styles.switchSubtitle}>Registered under State or Multi-State Co-operative Societies Act</Text>
        </View>
        <Switch
          value={isRegistered}
          onValueChange={setIsRegistered}
          thumbColor={isRegistered ? "#34D399" : "#64748B"}
          trackColor={{ false: "#334155", true: "#059669" }}
        />
      </View>

      {/* Metrics */}
      <View style={styles.metricsBox}>
        <View style={styles.metricRow}>
          <Text style={styles.metricLabel}>Member Priority Profits 100% Deduction</Text>
          <Text style={[styles.metricValue, { color: "#34D399" }]}>
            ₹{Math.round(result.memberPriorityProfitsDeduction).toLocaleString("en-IN")}
          </Text>
        </View>
        <View style={styles.metricRow}>
          <Text style={styles.metricLabel}>Sec 80P(2)(d) Inter-Coop Inflow Relief</Text>
          <Text style={[styles.metricValue, { color: "#34D399" }]}>
            ₹{Math.round(result.interCooperativeInvestmentDeduction).toLocaleString("en-IN")}
          </Text>
        </View>
        <View style={styles.metricRow}>
          <Text style={styles.metricLabel}>Sec 80P(2)(c) General Exemption Floor</Text>
          <Text style={[styles.metricValue, { color: "#38BDF8" }]}>
            ₹{Math.round(result.generalExemptionDeduction).toLocaleString("en-IN")}
          </Text>
        </View>
        <View style={styles.metricRow}>
          <Text style={styles.metricLabel}>Total Approved Sec 80P Deduction</Text>
          <Text style={[styles.metricValue, { color: "#34D399" }]}>
            ₹{Math.round(result.totalApprovedSection80pDeduction).toLocaleString("en-IN")}
          </Text>
        </View>
        <View style={styles.metricRow}>
          <Text style={styles.metricLabel}>Residual Taxable Income</Text>
          <Text style={[styles.metricValue, { color: "#F8FAFC" }]}>
            ₹{Math.round(result.residualTaxableIncome).toLocaleString("en-IN")}
          </Text>
        </View>
        <View style={[styles.metricRow, { borderBottomWidth: 0 }]}>
          <Text style={styles.metricLabel}>Direct Tax Saved (Sec 115BAD 22%)</Text>
          <Text style={[styles.metricValue, { color: "#34D399" }]}>
            ₹{Math.round(result.taxSaved).toLocaleString("en-IN")}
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
  sectionLabel: {
    color: "#64748B",
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  categoryRow: {
    flexDirection: "row",
    gap: 6,
    marginBottom: 14,
  },
  catBtn: {
    flex: 1,
    backgroundColor: "#0F172A",
    borderWidth: 1,
    borderColor: "#334155",
    borderRadius: 8,
    paddingVertical: 8,
    alignItems: "center",
  },
  catBtnActive: {
    backgroundColor: "#065F46",
    borderColor: "#10B981",
  },
  catBtnText: {
    color: "#94A3B8",
    fontSize: 10,
    fontWeight: "600",
    textAlign: "center",
  },
  catBtnTextActive: {
    color: "#F8FAFC",
    fontWeight: "700",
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
    marginBottom: 10,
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
  metricsBox: {
    backgroundColor: "#0F172A",
    borderRadius: 12,
    padding: 14,
    marginVertical: 10,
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
