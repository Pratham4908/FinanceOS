import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, Switch } from "react-native";
import { calculateSection54gbExemption } from "@/lib/section54gbStartupEquityRules";

export function Section54gbStartupEquityCard() {
  const [netSaleInput, setNetSaleInput] = useState<string>("20000000");
  const [ltcgInput, setLtcgInput] = useState<string>("12000000");
  const [subscriptionInput, setSubscriptionInput] = useState<string>("20000000");
  const [shareholdingInput, setShareholdingInput] = useState<string>("28");
  const [utilizedInput, setUtilizedInput] = useState<string>("20000000");
  const [isResidential, setIsResidential] = useState<boolean>(true);
  const [isDpiitEligible, setIsDpiitEligible] = useState<boolean>(true);

  const netSaleConsideration = parseFloat(netSaleInput) || 0;
  const longTermCapitalGain = parseFloat(ltcgInput) || 0;
  const equitySharesSubscriptionAmount = parseFloat(subscriptionInput) || 0;
  const shareholdingPercentageAfterSubscription = parseFloat(shareholdingInput) || 0;
  const utilizedForNewMachineryWithin1Year = parseFloat(utilizedInput) || 0;

  const result = calculateSection54gbExemption({
    isResidentialPropertyTransfer: isResidential,
    netSaleConsideration,
    longTermCapitalGain,
    equitySharesSubscriptionAmount,
    shareholdingPercentageAfterSubscription,
    isStartUpEligibleUnder80Iac: isDpiitEligible,
    utilizedForNewMachineryWithin1Year,
  });

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 338 • SEC 54GB</Text>
        </View>
        <Text style={styles.headerSubtitle}>Start-Up Equity Exemption</Text>
      </View>

      <Text style={styles.title}>Sec 54GB Capital Gains Start-Up Reinvestment</Text>
      <Text style={styles.description}>
        Exemption of LTCG from residential property transfer when invested in subscription of equity shares of an eligible
        DPIIT start-up (&gt; 25% voting rights) utilized for new plant and machinery within 1 year.
      </Text>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Net Sale Consideration (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={netSaleInput}
            onChangeText={setNetSaleInput}
            placeholder="20000000"
            placeholderTextColor="#71717A"
          />
        </View>

        <View style={styles.inputCol}>
          <Text style={styles.label}>Residential LTCG (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={ltcgInput}
            onChangeText={setLtcgInput}
            placeholder="12000000"
            placeholderTextColor="#71717A"
          />
        </View>
      </View>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Equity Subscription (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={subscriptionInput}
            onChangeText={setSubscriptionInput}
            placeholder="20000000"
            placeholderTextColor="#71717A"
          />
        </View>

        <View style={styles.inputCol}>
          <Text style={styles.label}>Equity Shareholding (%)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={shareholdingInput}
            onChangeText={setShareholdingInput}
            placeholder="28"
            placeholderTextColor="#71717A"
          />
        </View>
      </View>

      <View style={styles.singleInputRow}>
        <Text style={styles.label}>New Machinery Acquired within 1 Yr (₹)</Text>
        <TextInput
          style={styles.input}
          keyboardType="numeric"
          value={utilizedInput}
          onChangeText={setUtilizedInput}
          placeholder="20000000"
          placeholderTextColor="#71717A"
        />
      </View>

      <View style={styles.toggleRow}>
        <View style={styles.toggleItem}>
          <Text style={styles.toggleLabel}>Residential Asset</Text>
          <Switch
            value={isResidential}
            onValueChange={setIsResidential}
            trackColor={{ false: "#27272A", true: "#059669" }}
            thumbColor={isResidential ? "#34D399" : "#A1A1AA"}
          />
        </View>

        <View style={styles.toggleItem}>
          <Text style={styles.toggleLabel}>Sec 80-IAC Start-Up</Text>
          <Switch
            value={isDpiitEligible}
            onValueChange={setIsDpiitEligible}
            trackColor={{ false: "#27272A", true: "#059669" }}
            thumbColor={isDpiitEligible ? "#34D399" : "#A1A1AA"}
          />
        </View>
      </View>

      <View style={styles.kpiContainer}>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>Exempt LTCG</Text>
          <Text style={styles.kpiValueGreen}>₹{result.exemptCapitalGain.toLocaleString("en-IN")}</Text>
          <Text style={styles.kpiSub}>Under Section 54GB</Text>
        </View>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>Taxable LTCG</Text>
          <Text style={styles.kpiValue}>₹{result.taxableCapitalGain.toLocaleString("en-IN")}</Text>
          <Text style={styles.kpiSub}>
            {result.is100PercentExempt ? "100% Tax Immunity" : "Residual Taxable"}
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
  toggleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    backgroundColor: "#27272A",
    borderRadius: 10,
    padding: 12,
    marginVertical: 12,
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
    marginVertical: 12,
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
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 2,
  },
  kpiValueGreen: {
    color: "#34D399",
    fontSize: 18,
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
