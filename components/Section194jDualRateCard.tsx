import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, Switch, TouchableOpacity } from "react-native";
import {
  evaluateSection194jTds,
  Section194jCategory,
  SEC_194J_STANDARD_THRESHOLD,
} from "@/lib/section194jDualRateMatrixRules";

export function Section194jDualRateCard() {
  const [category, setCategory] = useState<Section194jCategory>("TECHNICAL_SERVICES_FTS");
  const [paymentInput, setPaymentInput] = useState<string>("50000");
  const [priorInput, setPriorInput] = useState<string>("0");
  const [hasValidPan, setHasValidPan] = useState<boolean>(true);

  const payment = parseFloat(paymentInput) || 0;
  const prior = parseFloat(priorInput) || 0;

  const result = evaluateSection194jTds({
    category,
    paymentAmount: payment,
    priorPaymentsInFyForSameCategory: prior,
    hasValidPan,
  });

  const categories: { label: string; cat: Section194jCategory; rate: string }[] = [
    { label: "Technical (FTS)", cat: "TECHNICAL_SERVICES_FTS", rate: "2%" },
    { label: "Professional", cat: "PROFESSIONAL_SERVICES", rate: "10%" },
    { label: "Call Centre", cat: "CALL_CENTRE_OPERATIONS", rate: "2%" },
    { label: "Director Remun.", cat: "DIRECTOR_REMUNERATION", rate: "10% (₹0 Thresh)" },
  ];

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 290 • SEC 194J</Text>
        </View>
        <Text style={styles.headerSubtitle}>Dual 2% vs 10% Matrix</Text>
      </View>

      <Text style={styles.title}>Professional vs Technical Services TDS</Text>
      <Text style={styles.description}>
        Post Finance Act 2020: Fees for Technical Services (FTS) & call centre services attract 2% TDS,
        while Professional services & director remuneration attract 10% TDS.
      </Text>

      <View style={styles.catGrid}>
        {categories.map((c) => (
          <TouchableOpacity
            key={c.cat}
            style={[styles.catBtn, category === c.cat && styles.catBtnActive]}
            onPress={() => setCategory(c.cat)}
          >
            <Text style={[styles.catBtnLabel, category === c.cat && styles.catBtnLabelActive]}>
              {c.label}
            </Text>
            <Text style={styles.catBtnRate}>{c.rate}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Invoice Amount (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={paymentInput}
            onChangeText={setPaymentInput}
            placeholder="50000"
            placeholderTextColor="#64748b"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Prior FY Invoices (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={priorInput}
            onChangeText={setPriorInput}
            placeholder="0"
            placeholderTextColor="#64748b"
          />
        </View>
      </View>

      <View style={styles.toggleRow}>
        <Text style={styles.toggleLabel}>Valid PAN Furnished:</Text>
        <Switch
          value={hasValidPan}
          onValueChange={setHasValidPan}
          thumbColor={hasValidPan ? "#38bdf8" : "#ef4444"}
        />
      </View>

      <View style={styles.resultBox}>
        <View style={styles.resHeaderRow}>
          <Text style={styles.resHeaderTitle}>Withholding Mandate:</Text>
          <Text
            style={[
              styles.rateBadge,
              result.isTdsApplicable
                ? result.tdsRatePercent === 2
                  ? styles.rateBlue
                  : styles.rateOrange
                : styles.rateGreen,
            ]}
          >
            {result.isTdsApplicable ? `DEDUCT @ ${result.tdsRatePercent}%` : "EXEMPT (NIL)"}
          </Text>
        </View>

        <View style={styles.statRow}>
          <Text style={styles.statLabel}>TDS Amount:</Text>
          <Text style={result.isTdsApplicable ? styles.valRed : styles.valGreen}>
            ₹{result.tdsAmount.toLocaleString("en-IN")}
          </Text>
        </View>

        <View style={styles.statRow}>
          <Text style={styles.statLabel}>Net Disbursal to Vendor:</Text>
          <Text style={styles.valWhite}>₹{result.netPayableToPayee.toLocaleString("en-IN")}</Text>
        </View>

        <View style={[styles.statRow, styles.divider]}>
          <Text style={styles.statLabel}>Category Threshold:</Text>
          <Text style={styles.valGray}>
            ₹{result.statutoryThreshold.toLocaleString("en-IN")} (Cumulative FY: ₹
            {result.cumulativeFyAmount.toLocaleString("en-IN")})
          </Text>
        </View>
      </View>

      <View style={styles.summaryBox}>
        <Text style={styles.summaryText}>📜 {result.legalProvisionSummary}</Text>
      </View>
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
    backgroundColor: "#312e81",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  tagText: {
    color: "#a5b4fc",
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
  catGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginBottom: 10,
  },
  catBtn: {
    flex: 1,
    minWidth: "47%",
    backgroundColor: "#1e293b",
    padding: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#334155",
  },
  catBtnActive: {
    backgroundColor: "#3730a3",
    borderColor: "#818cf8",
  },
  catBtnLabel: {
    fontSize: 11,
    color: "#94a3b8",
    fontWeight: "600",
  },
  catBtnLabelActive: {
    color: "#ffffff",
    fontWeight: "700",
  },
  catBtnRate: {
    fontSize: 10,
    color: "#6ee7b7",
    marginTop: 2,
    fontWeight: "700",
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
    marginBottom: 8,
    paddingBottom: 6,
    borderBottomWidth: 1,
    borderBottomColor: "#334155",
  },
  resHeaderTitle: {
    fontSize: 12,
    color: "#94a3b8",
  },
  rateBadge: {
    fontSize: 11,
    fontWeight: "800",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  rateBlue: {
    backgroundColor: "#0369a1",
    color: "#bae6fd",
  },
  rateOrange: {
    backgroundColor: "#9a3412",
    color: "#fed7aa",
  },
  rateGreen: {
    backgroundColor: "#065f46",
    color: "#a7f3d0",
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
    fontSize: 13,
    color: "#f8fafc",
    fontWeight: "700",
  },
  valGray: {
    fontSize: 11,
    color: "#94a3b8",
  },
  summaryBox: {
    backgroundColor: "#090d16",
    borderRadius: 8,
    padding: 8,
  },
  summaryText: {
    color: "#cbd5e1",
    fontSize: 11,
    lineHeight: 15,
  },
});

