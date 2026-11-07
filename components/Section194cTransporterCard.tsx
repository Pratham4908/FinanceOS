import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, Switch, TouchableOpacity } from "react-native";
import {
  evaluateSection194cTransporterTds,
  ContractorEntityType,
  SEC_194C_SINGLE_INVOICE_THRESHOLD,
  SEC_194C_AGGREGATE_FY_THRESHOLD,
} from "@/lib/section194cTransporterExemptionRules";

export function Section194cTransporterCard() {
  const [invoiceInput, setInvoiceInput] = useState<string>("45000");
  const [aggregateInput, setAggregateInput] = useState<string>("80000");
  const [contractorType, setContractorType] = useState<ContractorEntityType>("INDIVIDUAL_HUF");
  const [isTransporter, setIsTransporter] = useState<boolean>(true);
  const [ownsUnder10, setOwnsUnder10] = useState<boolean>(true);
  const [hasValidPan, setHasValidPan] = useState<boolean>(true);
  const [hasForm15I, setHasForm15I] = useState<boolean>(true);

  const invoiceAmount = parseFloat(invoiceInput) || 0;
  const aggregatePayments = parseFloat(aggregateInput) || 0;

  const result = evaluateSection194cTransporterTds({
    invoiceAmount,
    aggregateFinancialYearPayments: aggregatePayments,
    contractorType,
    isGoodsTransportContractor: isTransporter,
    ownsTenOrFewerGoodsCarriages: ownsUnder10,
    hasValidPan,
    hasSubmittedForm15IDeclaration: hasForm15I,
  });

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 287 • SEC 194C</Text>
        </View>
        <Text style={styles.headerSubtitle}>Goods Transporter Exemption</Text>
      </View>

      <Text style={styles.title}>Contractor TDS & Form 15J Validator</Text>
      <Text style={styles.description}>
        Validates Section 194C contractor withholding (1% / 2%) and Section 194C(6) nil TDS for
        small goods carriage transporters (≤ 10 vehicles) with Form 15I & 15J compliance.
      </Text>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Invoice Amount (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={invoiceInput}
            onChangeText={setInvoiceInput}
            placeholder="45000"
            placeholderTextColor="#64748b"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Prior FY Payouts (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={aggregateInput}
            onChangeText={setAggregateInput}
            placeholder="80000"
            placeholderTextColor="#64748b"
          />
        </View>
      </View>

      <View style={styles.typeSelector}>
        <TouchableOpacity
          style={[styles.typeBtn, contractorType === "INDIVIDUAL_HUF" && styles.typeBtnActive]}
          onPress={() => setContractorType("INDIVIDUAL_HUF")}
        >
          <Text
            style={[styles.typeBtnText, contractorType === "INDIVIDUAL_HUF" && styles.typeBtnTextActive]}
          >
            Individual / HUF (1%)
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.typeBtn, contractorType === "COMPANY_FIRM_LLP" && styles.typeBtnActive]}
          onPress={() => setContractorType("COMPANY_FIRM_LLP")}
        >
          <Text
            style={[styles.typeBtnText, contractorType === "COMPANY_FIRM_LLP" && styles.typeBtnTextActive]}
          >
            Company / LLP (2%)
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.toggleRow}>
        <Text style={styles.toggleLabel}>Goods Carriage Transporter:</Text>
        <Switch
          value={isTransporter}
          onValueChange={setIsTransporter}
          thumbColor={isTransporter ? "#38bdf8" : "#94a3b8"}
        />
      </View>

      {isTransporter && (
        <>
          <View style={styles.toggleRow}>
            <Text style={styles.toggleLabel}>Owns ≤ 10 Goods Vehicles in FY:</Text>
            <Switch
              value={ownsUnder10}
              onValueChange={setOwnsUnder10}
              thumbColor={ownsUnder10 ? "#34d399" : "#94a3b8"}
            />
          </View>
          <View style={styles.toggleRow}>
            <Text style={styles.toggleLabel}>Form 15I Declaration Furnished:</Text>
            <Switch
              value={hasForm15I}
              onValueChange={setHasForm15I}
              thumbColor={hasForm15I ? "#34d399" : "#94a3b8"}
            />
          </View>
        </>
      )}

      <View style={styles.toggleRow}>
        <Text style={styles.toggleLabel}>Valid PAN Quoted:</Text>
        <Switch
          value={hasValidPan}
          onValueChange={setHasValidPan}
          thumbColor={hasValidPan ? "#38bdf8" : "#ef4444"}
        />
      </View>

      <View style={styles.resultBox}>
        <View style={styles.statusRow}>
          <Text style={styles.statusLabel}>Withholding Status:</Text>
          <Text
            style={[
              styles.statusBadge,
              result.tdsApplicable ? styles.statusDeduct : styles.statusExempt,
            ]}
          >
            {result.tdsApplicable ? `DEDUCT TDS @ ${result.tdsRatePercent}%` : "0% NIL TDS EXEMPT"}
          </Text>
        </View>

        <View style={styles.resultRow}>
          <Text style={styles.resText}>TDS to Withhold:</Text>
          <Text style={result.tdsApplicable ? styles.valRed : styles.valGreen}>
            ₹{result.tdsAmount.toLocaleString("en-IN")}
          </Text>
        </View>

        <View style={styles.resultRow}>
          <Text style={styles.resText}>Net Payable to Vendor:</Text>
          <Text style={styles.valWhite}>₹{result.netPayableToContractor.toLocaleString("en-IN")}</Text>
        </View>

        {result.isForm15JRequired && (
          <View style={styles.complianceNotice}>
            <Text style={styles.complianceText}>
              📋 Form 15J Mandate: File electronic statement of 15I declarations with CIT by June 30th
              following the financial year end.
            </Text>
          </View>
        )}
      </View>

      <View style={styles.auditBox}>
        {result.auditTrail.map((log, idx) => (
          <Text key={idx} style={styles.auditText}>
            • {log}
          </Text>
        ))}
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
    backgroundColor: "#1e3a8a",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  tagText: {
    color: "#60a5fa",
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
    marginBottom: 12,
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
  typeSelector: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 10,
  },
  typeBtn: {
    flex: 1,
    backgroundColor: "#1e293b",
    paddingVertical: 6,
    borderRadius: 8,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#334155",
  },
  typeBtnActive: {
    backgroundColor: "#1d4ed8",
    borderColor: "#60a5fa",
  },
  typeBtnText: {
    fontSize: 11,
    color: "#94a3b8",
    fontWeight: "600",
  },
  typeBtnTextActive: {
    color: "#ffffff",
    fontWeight: "700",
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
    marginTop: 10,
    marginBottom: 10,
  },
  statusRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
    paddingBottom: 6,
    borderBottomWidth: 1,
    borderBottomColor: "#334155",
  },
  statusLabel: {
    fontSize: 12,
    color: "#94a3b8",
  },
  statusBadge: {
    fontSize: 11,
    fontWeight: "800",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  statusDeduct: {
    backgroundColor: "#7f1d1d",
    color: "#fca5a5",
  },
  statusExempt: {
    backgroundColor: "#065f46",
    color: "#6ee7b7",
  },
  resultRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginVertical: 2,
  },
  resText: {
    fontSize: 12,
    color: "#94a3b8",
  },
  valRed: {
    fontSize: 13,
    fontWeight: "700",
    color: "#f87171",
  },
  valGreen: {
    fontSize: 13,
    fontWeight: "700",
    color: "#4ade80",
  },
  valWhite: {
    fontSize: 13,
    fontWeight: "700",
    color: "#f8fafc",
  },
  complianceNotice: {
    backgroundColor: "#0c4a6e",
    borderRadius: 6,
    padding: 8,
    marginTop: 8,
  },
  complianceText: {
    color: "#bae6fd",
    fontSize: 11,
    lineHeight: 15,
  },
  auditBox: {
    backgroundColor: "#090d16",
    borderRadius: 8,
    padding: 8,
  },
  auditText: {
    color: "#94a3b8",
    fontSize: 11,
    lineHeight: 16,
    marginVertical: 1,
  },
});

