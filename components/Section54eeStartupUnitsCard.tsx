import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, Switch } from "react-native";
import { calculateSection54eeExemption } from "@/lib/section54eeStartupUnitsRules";

export function Section54eeStartupUnitsCard() {
  const [ltcgInput, setLtcgInput] = useState<string>("8000000"); // 80 Lakhs
  const [reinvestmentInput, setReinvestmentInput] = useState<string>("5000000"); // 50 Lakhs
  const [monthsElapsedInput, setMonthsElapsedInput] = useState<string>("4");
  const [priorInvestedInput, setPriorInvestedInput] = useState<string>("0");
  const [isLtcgAsset, setIsLtcgAsset] = useState<boolean>(true);
  const [isPledgedOrSold, setIsPledgedOrSold] = useState<boolean>(false);

  const longTermCapitalGain = parseFloat(ltcgInput) || 0;
  const reinvestmentInNotifiedFundUnits = parseFloat(reinvestmentInput) || 0;
  const monthsElapsedBeforeInvestment = parseFloat(monthsElapsedInput) || 0;
  const alreadyInvestedInCurrentOrSubsequentFy = parseFloat(priorInvestedInput) || 0;

  const result = calculateSection54eeExemption({
    isLongTermCapitalAsset: isLtcgAsset,
    longTermCapitalGain,
    reinvestmentInNotifiedFundUnits,
    monthsElapsedBeforeInvestment,
    alreadyInvestedInCurrentOrSubsequentFy,
    isUnitsPledgedOrSoldWithin3Years: isPledgedOrSold,
    ltcgTaxRatePercent: 12.5,
  });

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 348 • SEC 54EE</Text>
        </View>
        <Text style={styles.headerSubtitle}>Start-Up Fund Units</Text>
      </View>

      <Text style={styles.title}>Sec 54EE Start-Up AIF Units Capital Gains Exemption</Text>
      <Text style={styles.description}>
        Exemption of LTCG up to ₹50 Lakhs upon reinvestment in units of specified start-up Alternative Investment Funds (AIFs)
        within 6 months. Strict 3-year lock-in against transfer or pledge under Section 54EE(2).
      </Text>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Long-Term Capital Gain (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={ltcgInput}
            onChangeText={setLtcgInput}
            placeholder="8000000"
            placeholderTextColor="#71717A"
          />
        </View>

        <View style={styles.inputCol}>
          <Text style={styles.label}>Fund Units Reinvestment (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={reinvestmentInput}
            onChangeText={setReinvestmentInput}
            placeholder="5000000"
            placeholderTextColor="#71717A"
          />
        </View>
      </View>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Months Before Investment (&lt;= 6)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={monthsElapsedInput}
            onChangeText={setMonthsElapsedInput}
            placeholder="4"
            placeholderTextColor="#71717A"
          />
        </View>

        <View style={styles.inputCol}>
          <Text style={styles.label}>Prior Invested in Cap (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={priorInvestedInput}
            onChangeText={setPriorInvestedInput}
            placeholder="0"
            placeholderTextColor="#71717A"
          />
        </View>
      </View>

      <View style={styles.toggleRow}>
        <View style={styles.toggleItem}>
          <Text style={styles.toggleLabel}>Long-Term Capital Asset</Text>
          <Switch
            value={isLtcgAsset}
            onValueChange={setIsLtcgAsset}
            trackColor={{ false: "#27272A", true: "#059669" }}
            thumbColor={isLtcgAsset ? "#34D399" : "#A1A1AA"}
          />
        </View>

        <View style={styles.toggleItem}>
          <Text style={styles.toggleLabel}>Pledged/Sold &lt; 3 Yrs</Text>
          <Switch
            value={isPledgedOrSold}
            onValueChange={setIsPledgedOrSold}
            trackColor={{ false: "#27272A", true: "#EF4444" }}
            thumbColor={isPledgedOrSold ? "#F87171" : "#A1A1AA"}
          />
        </View>
      </View>

      <View style={styles.kpiContainer}>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>Exempt Capital Gain</Text>
          <Text style={styles.kpiValueGreen}>₹{result.exemptCapitalGain.toLocaleString("en-IN")}</Text>
          <Text style={styles.kpiSub}>Capped at ₹50 Lakhs</Text>
        </View>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>Tax Saved (12.5%)</Text>
          <Text style={styles.kpiValueGreen}>₹{result.taxSaved.toLocaleString("en-IN")}</Text>
          <Text style={styles.kpiSub}>Under Section 54EE</Text>
        </View>
      </View>

      <View style={styles.kpiContainer}>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>Taxable Residual LTCG</Text>
          <Text style={styles.kpiValue}>₹{result.taxableCapitalGain.toLocaleString("en-IN")}</Text>
          <Text style={styles.kpiSub}>Remaining Capital Gain</Text>
        </View>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>3-Yr Clawback Status</Text>
          <Text style={result.isExemptionRevokedDueToPledgeOrSale ? styles.kpiValueRed : styles.kpiValueGreen}>
            {result.isExemptionRevokedDueToPledgeOrSale ? "REVOKED / TAXABLE" : "COMPLIANT LOCK-IN"}
          </Text>
          <Text style={styles.kpiSub}>
            {result.isExemptionRevokedDueToPledgeOrSale
              ? `Deemed LTCG: ₹${result.deemedCapitalGainInYearOfRevocation.toLocaleString("en-IN")}`
              : "3-Year Lock-in Intact"}
          </Text>
        </View>
      </View>

      {result.disqualificationReason ? (
        <View style={styles.alertBox}>
          <Text style={styles.alertText}>{result.disqualificationReason}</Text>
        </View>
      ) : null}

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
  inputsGrid: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 12,
  },
  inputCol: {
    flex: 1,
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
  toggleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    backgroundColor: "#27272A",
    borderRadius: 10,
    padding: 12,
    marginVertical: 6,
  },
  toggleItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  toggleLabel: {
    color: "#E4E4E7",
    fontSize: 13,
    fontWeight: "500",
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
  kpiValueRed: {
    color: "#F87171",
    fontSize: 17,
    fontWeight: "700",
    marginBottom: 2,
  },
  kpiSub: {
    color: "#71717A",
    fontSize: 11,
  },
  alertBox: {
    backgroundColor: "rgba(239, 68, 68, 0.15)",
    borderWidth: 1,
    borderColor: "rgba(239, 68, 68, 0.3)",
    padding: 10,
    borderRadius: 8,
    marginVertical: 8,
  },
  alertText: {
    color: "#F87171",
    fontSize: 12,
    lineHeight: 16,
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
