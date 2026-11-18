import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, Switch, TouchableOpacity } from "react-native";
import {
  evaluateSection194ibRentTds,
  SEC_194IB_MONTHLY_THRESHOLD,
  SEC_194IB_BUDGET_2024_NEW_RATE,
} from "@/lib/section194ibMonthlyRentTdsRules";

export function Section194ibMonthlyRentTdsCard() {
  const [rentInput, setRentInput] = useState<string>("60000");
  const [monthsInput, setMonthsInput] = useState<string>("12");
  const [isPostOct2024, setIsPostOct2024] = useState<boolean>(true);
  const [hasLandlordPan, setHasLandlordPan] = useState<boolean>(true);

  const rent = parseFloat(rentInput) || 0;
  const months = parseInt(monthsInput, 10) || 12;

  const result = evaluateSection194ibRentTds({
    monthlyRentAmount: rent,
    monthsOccupiedInFy: months,
    deductionDateIso: isPostOct2024 ? "2025-03-31" : "2024-06-30",
    hasValidLandlordPan: hasLandlordPan,
  });

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 307 • SEC 194-IB</Text>
        </View>
        <Text style={styles.headerSubtitle}>Rent &gt; ₹50k/mo TDS Sentinel</Text>
      </View>

      <Text style={styles.title}>Individual Rent TDS &amp; Rent-Cap Guard</Text>
      <Text style={styles.description}>
        Budget 2024 reduced Section 194-IB TDS to 2% (from 5%) on rent exceeding ₹50,000/month.
        Section 194-IB(4) guarantees TDS deduction can NEVER exceed the last month's rent!
      </Text>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Monthly Rent (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={rentInput}
            onChangeText={setRentInput}
            placeholder="60000"
            placeholderTextColor="#64748b"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Months Occupied in FY</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={monthsInput}
            onChangeText={setMonthsInput}
            placeholder="12"
            placeholderTextColor="#64748b"
          />
        </View>
      </View>

      <View style={styles.toggleRow}>
        <Text style={styles.toggleLabel}>Deduction on/after 1 Oct 2024 (2% rate):</Text>
        <Switch
          value={isPostOct2024}
          onValueChange={setIsPostOct2024}
          thumbColor={isPostOct2024 ? "#38bdf8" : "#94a3b8"}
        />
      </View>

      <View style={styles.toggleRow}>
        <Text style={styles.toggleLabel}>Landlord Valid PAN Furnished:</Text>
        <Switch
          value={hasLandlordPan}
          onValueChange={setHasLandlordPan}
          thumbColor={hasLandlordPan ? "#34d399" : "#ef4444"}
        />
      </View>

      <View style={styles.resultBox}>
        <View style={styles.resHeaderRow}>
          <Text style={styles.resHeaderTitle}>Withholding Verdict:</Text>
          <Text
            style={[
              styles.rateBadge,
              result.isTdsApplicable ? styles.badgeDeduct : styles.badgeExempt,
            ]}
          >
            {result.isTdsApplicable
              ? `DEDUCT ${result.applicableRatePercent}% IN MARCH`
              : "0% NIL TDS EXEMPT"}
          </Text>
        </View>

        <View style={styles.statRow}>
          <Text style={styles.statLabel}>Annual Total Rent:</Text>
          <Text style={styles.valWhite}>
            ₹{result.totalAnnualRentPaid.toLocaleString("en-IN")}
          </Text>
        </View>

        <View style={styles.statRow}>
          <Text style={styles.statLabel}>Final TDS to Deduct (in March):</Text>
          <Text style={result.isTdsApplicable ? styles.valRed : styles.valGreen}>
            ₹{result.finalTdsToDeduct.toLocaleString("en-IN")}
          </Text>
        </View>

        <View style={[styles.statRow, styles.divider]}>
          <Text style={styles.statLabel}>Net Last Month Rent to Landlord:</Text>
          <Text style={styles.valGreen}>
            ₹{result.netLastMonthRentPayableToLandlord.toLocaleString("en-IN")}
          </Text>
        </View>

        {result.isRentCapGuardActivated && (
          <View style={styles.guardNotice}>
            <Text style={styles.guardNoticeText}>
              🛡️ Section 194-IB(4) Rent-Cap Guard Active: Raw 20% non-PAN TDS (₹
              {result.rawCalculatedTds.toLocaleString("en-IN")}) capped at last month's rent (₹
              {result.monthlyRentAmount.toLocaleString("en-IN")}).
            </Text>
          </View>
        )}
      </View>

      <View style={styles.notesBox}>
        {result.complianceNotes.map((note, idx) => (
          <Text key={idx} style={styles.noteText}>
            • {note}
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
    color: "#93c5fd",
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
  badgeDeduct: {
    backgroundColor: "#7f1d1d",
    color: "#fca5a5",
  },
  badgeExempt: {
    backgroundColor: "#065f46",
    color: "#6ee7b7",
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
  valWhite: {
    fontSize: 13,
    color: "#f8fafc",
    fontWeight: "700",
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
  guardNotice: {
    backgroundColor: "#064e3b",
    borderRadius: 6,
    padding: 8,
    marginTop: 6,
  },
  guardNoticeText: {
    color: "#6ee7b7",
    fontSize: 11,
    lineHeight: 15,
  },
  notesBox: {
    backgroundColor: "#090d16",
    borderRadius: 8,
    padding: 8,
  },
  noteText: {
    color: "#cbd5e1",
    fontSize: 11,
    lineHeight: 15,
    marginVertical: 1,
  },
});

