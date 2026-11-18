import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, Switch, TouchableOpacity } from "react-native";
import { calculateSection80laExemption, IfscBusinessActivity } from "@/lib/section80laGiftCityRules";

export function Section80laGiftCityCard() {
  const [incomeInput, setIncomeInput] = useState<string>("50000000");
  const [gtiInput, setGtiInput] = useState<string>("50000000");
  const [yearsInput, setYearsInput] = useState<string>("3");
  const [businessActivity, setBusinessActivity] = useState<IfscBusinessActivity>(
    "AIRCRAFT_OR_SHIP_LEASING",
  );
  const [isIfscaRegistered, setIsIfscaRegistered] = useState<boolean>(true);
  const [isChosenBlock, setIsChosenBlock] = useState<boolean>(true);
  const [hasForm10Ccf, setHasForm10Ccf] = useState<boolean>(true);
  const [isMatApplicable, setIsMatApplicable] = useState<boolean>(true);

  const netIncomeFromIfsc = parseFloat(incomeInput) || 0;
  const grossTotalIncome = parseFloat(gtiInput) || 0;
  const yearsSinceRegistration = parseInt(yearsInput, 10) || 3;

  const result = calculateSection80laExemption({
    isRegisteredWithIfsca: isIfscaRegistered,
    businessActivity,
    yearsSinceIfscaRegistration: yearsSinceRegistration,
    isYearWithinChosen10YearBlock: isChosenBlock,
    hasFurnishedForm10CcfAudit: hasForm10Ccf,
    netIncomeFromIfscOperations: netIncomeFromIfsc,
    grossTotalIncome,
    isMatApplicable,
  });

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 334 • SEC 80LA & IFSC</Text>
        </View>
        <Text style={styles.headerSubtitle}>GIFT City 100% Tax Holiday</Text>
      </View>

      <Text style={styles.title}>IFSC GIFT City 100% Profit Holiday & 9% MAT</Text>
      <Text style={styles.description}>
        100% deduction for 10 consecutive assessment years out of 15 years for units in GIFT City IFSC.
        Covers aircraft/ship leasing, offshore banking, and fund management. Concessional 9% MAT under Section 115JB(7).
      </Text>

      <View style={styles.typeSelectorRow}>
        <Text style={styles.label}>IFSC Authorized Activity</Text>
        <View style={styles.typeButtons}>
          <TouchableOpacity
            style={[styles.typeBtn, businessActivity === "AIRCRAFT_OR_SHIP_LEASING" && styles.typeBtnActive]}
            onPress={() => setBusinessActivity("AIRCRAFT_OR_SHIP_LEASING")}
          >
            <Text
              style={[
                styles.typeBtnText,
                businessActivity === "AIRCRAFT_OR_SHIP_LEASING" && styles.typeBtnTextActive,
              ]}
            >
              Aircraft Leasing
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.typeBtn, businessActivity === "OFFSHORE_BANKING_UNIT" && styles.typeBtnActive]}
            onPress={() => setBusinessActivity("OFFSHORE_BANKING_UNIT")}
          >
            <Text
              style={[
                styles.typeBtnText,
                businessActivity === "OFFSHORE_BANKING_UNIT" && styles.typeBtnTextActive,
              ]}
            >
              Offshore Banking
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.typeBtn, businessActivity === "AIF_FUND_MANAGEMENT" && styles.typeBtnActive]}
            onPress={() => setBusinessActivity("AIF_FUND_MANAGEMENT")}
          >
            <Text
              style={[
                styles.typeBtnText,
                businessActivity === "AIF_FUND_MANAGEMENT" && styles.typeBtnTextActive,
              ]}
            >
              AIF Manager
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>IFSC Net Income (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={incomeInput}
            onChangeText={setIncomeInput}
            placeholder="50000000"
            placeholderTextColor="#64748b"
          />
        </View>

        <View style={styles.inputCol}>
          <Text style={styles.label}>Years Since Registration</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={yearsInput}
            onChangeText={setYearsInput}
            placeholder="3"
            placeholderTextColor="#64748b"
          />
        </View>
      </View>

      <View style={styles.switchRow}>
        <View style={styles.switchCol}>
          <Text style={styles.switchLabel}>IFSCA Statutory License Active?</Text>
          <Text style={styles.switchSublabel}>Regulatory authorization in GIFT City</Text>
        </View>
        <Switch
          value={isIfscaRegistered}
          onValueChange={setIsIfscaRegistered}
          trackColor={{ false: "#334155", true: "#10b981" }}
          thumbColor="#ffffff"
        />
      </View>

      <View style={styles.switchRow}>
        <View style={styles.switchCol}>
          <Text style={styles.switchLabel}>Furnished Form 10CCF Audit Report?</Text>
          <Text style={styles.switchSublabel}>Chartered accountant electronic certification</Text>
        </View>
        <Switch
          value={hasForm10Ccf}
          onValueChange={setHasForm10Ccf}
          trackColor={{ false: "#334155", true: "#10b981" }}
          thumbColor="#ffffff"
        />
      </View>

      <View style={[styles.resultCard, result.isEligible ? styles.eligibleBg : styles.ineligibleBg]}>
        <View style={styles.resultHeader}>
          <Text style={styles.resultStatus}>
            {result.isEligible ? "100% TAX HOLIDAY APPROVED (SEC 80LA)" : "IFSC TAX HOLIDAY DISQUALIFIED"}
          </Text>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Deductible Income</Text>
            <Text style={[styles.statValue, { color: "#10b981" }]}>
              ₹{result.deductibleAmount.toLocaleString("en-IN")}
            </Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Normal Tax Saved (25%)</Text>
            <Text style={[styles.statValue, { color: "#38bdf8" }]}>
              ₹{result.taxSavedAtNormalRate.toLocaleString("en-IN")}
            </Text>
          </View>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Concessional MAT Rate</Text>
            <Text style={[styles.statValue, { color: "#ec4899" }]}>
              {result.matRateApplicablePercent}% (vs standard 15%)
            </Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Estimated MAT Payable</Text>
            <Text style={[styles.statValue, { color: "#e2e8f0" }]}>
              ₹{result.estimatedConcessionalMat.toLocaleString("en-IN")}
            </Text>
          </View>
        </View>

        {result.disqualificationReason ? (
          <View style={styles.warningBox}>
            <Text style={styles.warningText}>{result.disqualificationReason}</Text>
          </View>
        ) : null}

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
    backgroundColor: "rgba(236, 72, 153, 0.15)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "rgba(236, 72, 153, 0.3)",
  },
  tagText: {
    color: "#f472b6",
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
  typeSelectorRow: {
    marginBottom: 12,
  },
  typeButtons: {
    flexDirection: "row",
    gap: 8,
    marginTop: 4,
  },
  typeBtn: {
    flex: 1,
    backgroundColor: "#0f172a",
    borderWidth: 1,
    borderColor: "#334155",
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: "center",
  },
  typeBtnActive: {
    borderColor: "#f472b6",
    backgroundColor: "rgba(236, 72, 153, 0.12)",
  },
  typeBtnText: {
    fontSize: 11,
    color: "#94a3b8",
    fontWeight: "600",
  },
  typeBtnTextActive: {
    color: "#f472b6",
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
  eligibleBg: {
    backgroundColor: "rgba(236, 72, 153, 0.08)",
    borderColor: "rgba(236, 72, 153, 0.3)",
  },
  ineligibleBg: {
    backgroundColor: "rgba(239, 68, 68, 0.08)",
    borderColor: "rgba(239, 68, 68, 0.3)",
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
  warningBox: {
    backgroundColor: "rgba(239, 68, 68, 0.15)",
    padding: 10,
    borderRadius: 8,
    marginBottom: 10,
  },
  warningText: {
    color: "#fca5a5",
    fontSize: 12,
    lineHeight: 16,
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
