import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, Switch } from "react-native";
import { calculateSection80mDeduction } from "@/lib/section80mInterCorporateDividendRules";

export function Section80mInterCorporateDividendCard() {
  const [domesticDivInput, setDomesticDivInput] = useState<string>("50000000"); // 5 Cr
  const [foreignDivInput, setForeignDivInput] = useState<string>("20000000"); // 2 Cr
  const [trustDivInput, setTrustDivInput] = useState<string>("10000000"); // 1 Cr
  const [distributedInput, setDistributedInput] = useState<string>("80000000"); // 8 Cr
  const [gtiInput, setGtiInput] = useState<string>("200000000"); // 20 Cr
  const [taxRateInput, setTaxRateInput] = useState<string>("22");
  const [isDomesticCo, setIsDomesticCo] = useState<boolean>(true);

  const dividendReceivedFromDomesticCompanies = parseFloat(domesticDivInput) || 0;
  const dividendReceivedFromForeignCompanies = parseFloat(foreignDivInput) || 0;
  const dividendReceivedFromBusinessTrusts = parseFloat(trustDivInput) || 0;
  const dividendDistributedToOwnShareholdersBeforeDueDate = parseFloat(distributedInput) || 0;
  const grossTotalIncomeOfCompany = parseFloat(gtiInput) || 0;
  const corporateTaxRatePercent = parseFloat(taxRateInput) || 22;

  const result = calculateSection80mDeduction({
    isDomesticCompany: isDomesticCo,
    dividendReceivedFromDomesticCompanies,
    dividendReceivedFromForeignCompanies,
    dividendReceivedFromBusinessTrusts,
    dividendDistributedToOwnShareholdersBeforeDueDate,
    grossTotalIncomeOfCompany,
    corporateTaxRatePercent,
  });

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 358 • SEC 80M</Text>
        </View>
        <Text style={styles.headerSubtitle}>Inter-Corporate Dividend</Text>
      </View>

      <Text style={styles.title}>Sec 80M Inter-Corporate Dividend Double-Tax Relief</Text>
      <Text style={styles.description}>
        Complete elimination of cascading corporate tax on inbound dividends received by domestic companies from domestic/foreign
        entities or REITs, to the extent redistributed to own shareholders before statutory due date.
      </Text>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Domestic Dividends Recd (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={domesticDivInput}
            onChangeText={setDomesticDivInput}
            placeholder="50000000"
            placeholderTextColor="#71717A"
          />
        </View>

        <View style={styles.inputCol}>
          <Text style={styles.label}>Foreign Co / REIT Divs (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={foreignDivInput}
            onChangeText={setForeignDivInput}
            placeholder="20000000"
            placeholderTextColor="#71717A"
          />
        </View>
      </View>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Redistributed to Shareholders (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={distributedInput}
            onChangeText={setDistributedInput}
            placeholder="80000000"
            placeholderTextColor="#71717A"
          />
        </View>

        <View style={styles.inputCol}>
          <Text style={styles.label}>Corporate Tax Rate (%)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={taxRateInput}
            onChangeText={setTaxRateInput}
            placeholder="22"
            placeholderTextColor="#71717A"
          />
        </View>
      </View>

      <View style={styles.singleToggleRow}>
        <Text style={styles.toggleLabel}>Assessee is Domestic Company (Registered in India)</Text>
        <Switch
          value={isDomesticCo}
          onValueChange={setIsDomesticCo}
          trackColor={{ false: "#27272A", true: "#059669" }}
          thumbColor={isDomesticCo ? "#34D399" : "#A1A1AA"}
        />
      </View>

      <View style={styles.kpiContainer}>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>Approved 80M Deduction</Text>
          <Text style={styles.kpiValueGreen}>₹{result.approvedSection80mDeduction.toLocaleString("en-IN")}</Text>
          <Text style={styles.kpiSub}>100% Cascading Shield</Text>
        </View>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>Corporate Tax Saved</Text>
          <Text style={styles.kpiValueGreen}>₹{result.corporateTaxSaved.toLocaleString("en-IN")}</Text>
          <Text style={styles.kpiSub}>At {corporateTaxRatePercent}% Tax Bracket</Text>
        </View>
      </View>

      <View style={styles.kpiContainer}>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>Total Dividend Received</Text>
          <Text style={styles.kpiValue}>₹{result.totalQualifiedDividendReceived.toLocaleString("en-IN")}</Text>
          <Text style={styles.kpiSub}>Inbound Income</Text>
        </View>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>Retained Taxable Dividend</Text>
          <Text style={result.taxableDividendRetained > 0 ? styles.kpiValueRed : styles.kpiValueGreen}>
            ₹{result.taxableDividendRetained.toLocaleString("en-IN")}
          </Text>
          <Text style={styles.kpiSub}>{result.isCascadingTaxCompletelyEliminated ? "Zero Retained Tax" : "Subject to Tax"}</Text>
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
  singleToggleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#27272A",
    borderRadius: 10,
    padding: 12,
    marginVertical: 6,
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
