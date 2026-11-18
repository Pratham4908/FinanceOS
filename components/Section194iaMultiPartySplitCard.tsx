import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, Switch } from "react-native";
import {
  calculateSection194iaMultiPartyTds,
} from "@/lib/section194iaMultiPartySplitRules";

export function Section194iaMultiPartySplitCard() {
  const [agreedConsiderationInput, setAgreedConsiderationInput] = useState<string>("8000000"); // 80 Lakhs
  const [stampDutyValueInput, setStampDutyValueInput] = useState<string>("7500000"); // 75 Lakhs
  const [coBuyersCountInput, setCoBuyersCountInput] = useState<string>("2"); // 2 Co-Buyers
  const [isAgricultural, setIsAgricultural] = useState<boolean>(false);
  const [isPostOct2024, setIsPostOct2024] = useState<boolean>(true);

  const agreedConsideration = parseFloat(agreedConsiderationInput) || 0;
  const stampDutyValue = parseFloat(stampDutyValueInput) || 0;
  const coBuyersCount = Math.max(1, parseInt(coBuyersCountInput, 10) || 1);

  // Divide shares equally across co-buyers
  const buyerSharePct = 100 / coBuyersCount;
  const coBuyers = Array.from({ length: coBuyersCount }, (_, i) => ({
    buyerName: `Co-Buyer ${i + 1}`,
    sharePercentage: buyerSharePct,
    hasValidPan: true,
  }));

  const coSellers = [
    {
      sellerName: "Sole Seller / Landlord",
      sharePercentage: 100,
      isResident: true,
      hasValidPan: true,
    },
  ];

  const result = calculateSection194iaMultiPartyTds({
    propertyAgreedConsideration: agreedConsideration,
    propertyStampDutyValue: stampDutyValue,
    isAgriculturalLand: isAgricultural,
    coBuyers,
    coSellers,
    transactionDateIsOnOrAfterOct1_2024: isPostOct2024,
  });

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 343 • SEC 194-IA</Text>
        </View>
        <Text style={styles.headerSubtitle}>Budget 2024 Anti-Avoidance</Text>
      </View>

      <Text style={styles.title}>Sec 194-IA Real Estate TDS Multi-Party Sentinel</Text>
      <Text style={styles.description}>
        Finance (No. 2) Act, 2024 aggregate anti-avoidance mandate (effective 01.10.2024): The ₹50 Lakh threshold is evaluated
        on total property value. Co-buyers paying under ₹50 Lakhs each MUST still deduct 1% TDS if aggregate exceeds ₹50 Lakhs.
      </Text>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Agreed Consideration (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={agreedConsiderationInput}
            onChangeText={setAgreedConsiderationInput}
            placeholder="8000000"
            placeholderTextColor="#71717A"
          />
        </View>

        <View style={styles.inputCol}>
          <Text style={styles.label}>Stamp Duty Value (SDV) (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={stampDutyValueInput}
            onChangeText={setStampDutyValueInput}
            placeholder="7500000"
            placeholderTextColor="#71717A"
          />
        </View>
      </View>

      <View style={styles.singleInputRow}>
        <Text style={styles.label}>Number of Co-Buyers (Splitting Consideration)</Text>
        <TextInput
          style={styles.input}
          keyboardType="numeric"
          value={coBuyersCountInput}
          onChangeText={setCoBuyersCountInput}
          placeholder="2"
          placeholderTextColor="#71717A"
        />
      </View>

      <View style={styles.toggleRow}>
        <View style={styles.toggleItem}>
          <Text style={styles.toggleLabel}>Post-Oct 1, 2024 Amendment</Text>
          <Switch
            value={isPostOct2024}
            onValueChange={setIsPostOct2024}
            trackColor={{ false: "#27272A", true: "#059669" }}
            thumbColor={isPostOct2024 ? "#34D399" : "#A1A1AA"}
          />
        </View>

        <View style={styles.toggleItem}>
          <Text style={styles.toggleLabel}>Rural Agricultural Land</Text>
          <Switch
            value={isAgricultural}
            onValueChange={setIsAgricultural}
            trackColor={{ false: "#27272A", true: "#EF4444" }}
            thumbColor={isAgricultural ? "#F87171" : "#A1A1AA"}
          />
        </View>
      </View>

      <View style={styles.kpiContainer}>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>TDS Applicability</Text>
          <Text style={result.isTdsMandatory ? styles.kpiValueGreen : styles.kpiValue}>
            {result.isTdsMandatory ? "1% TDS MANDATORY" : "EXEMPT (NIL)"}
          </Text>
          <Text style={styles.kpiSub}>Aggregate Threshold Evaluation</Text>
        </View>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>Aggregate TDS Total</Text>
          <Text style={styles.kpiValueGreen}>₹{result.totalTdsAcrossAllBuyers.toLocaleString("en-IN")}</Text>
          <Text style={styles.kpiSub}>Form 26QB Required</Text>
        </View>
      </View>

      {/* Breakdown per buyer */}
      <View style={styles.breakdownBox}>
        <Text style={styles.breakdownTitle}>Per Co-Buyer Withholding Schedule</Text>
        {result.buyerWithholdings.map((bw, index) => (
          <View key={index} style={styles.buyerRow}>
            <Text style={styles.buyerName}>
              {bw.buyerName} ({(100 / coBuyersCount).toFixed(0)}% Share: ₹{bw.shareValueAmount.toLocaleString("en-IN")})
            </Text>
            <Text style={styles.buyerTds}>TDS: ₹{bw.tdsDeductible.toLocaleString("en-IN")} (1%)</Text>
          </View>
        ))}
      </View>

      {result.exemptionGround ? (
        <View style={styles.alertBox}>
          <Text style={styles.alertText}>{result.exemptionGround}</Text>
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
    backgroundColor: "rgba(239, 68, 68, 0.15)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(239, 68, 68, 0.3)",
  },
  tagText: {
    color: "#F87171",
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
  kpiSub: {
    color: "#71717A",
    fontSize: 11,
  },
  breakdownBox: {
    backgroundColor: "#27272A",
    borderRadius: 10,
    padding: 12,
    marginVertical: 8,
  },
  breakdownTitle: {
    color: "#FAFAFA",
    fontSize: 12,
    fontWeight: "600",
    marginBottom: 8,
  },
  buyerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 4,
    borderBottomWidth: 1,
    borderBottomColor: "#3F3F46",
  },
  buyerName: {
    color: "#D4D4D8",
    fontSize: 12,
  },
  buyerTds: {
    color: "#34D399",
    fontSize: 12,
    fontWeight: "600",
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
