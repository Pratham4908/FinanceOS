import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from "react-native";
import {
  calculateSgbInheritanceTaxStatus,
  SgbExitRoute,
} from "@/lib/sgbInheritanceTransmissionRules";

export function SgbInheritanceTransmissionCard() {
  const [issuePriceInput, setIssuePriceInput] = useState<string>("3119");
  const [redemptionPriceInput, setRedemptionPriceInput] = useState<string>("7500");
  const [gramsInput, setGramsInput] = useState<string>("100");
  const [deceasedTenureInput, setDeceasedTenureInput] = useState<string>("4");
  const [nomineeTenureInput, setNomineeTenureInput] = useState<string>("2");
  const [exitRoute, setExitRoute] = useState<SgbExitRoute>("RBI_FINAL_MATURITY_OR_BUYBACK_WINDOW");

  const originalIssuePricePerGram = parseFloat(issuePriceInput) || 0;
  const currentMarketOrRedemptionPricePerGram = parseFloat(redemptionPriceInput) || 0;
  const totalGramsTransmitted = parseFloat(gramsInput) || 0;
  const yearsHeldByDeceasedInvestor = parseFloat(deceasedTenureInput) || 0;
  const yearsHeldByNominee = parseFloat(nomineeTenureInput) || 0;

  const result = calculateSgbInheritanceTaxStatus({
    originalIssuePricePerGram,
    currentMarketOrRedemptionPricePerGram,
    totalGramsTransmitted,
    yearsHeldByDeceasedInvestor,
    yearsHeldByNominee,
    exitRoute,
    nomineeTaxSlabRate: 0.3,
  });

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 344 • SGB & SEC 47(viic)</Text>
        </View>
        <Text style={styles.headerSubtitle}>Inheritance Transmission</Text>
      </View>

      <Text style={styles.title}>SGB Premature Inheritance & Tax-Free Transmission</Text>
      <Text style={styles.description}>
        Transmission on demise is not a transfer under Sec 47(iii). Nominee inherits deceased owner's cost and holding period
        under Sec 49(1) &amp; Sec 2(42A). Complete 100% tax exemption under Sec 47(viic) is preserved upon RBI redemption.
      </Text>

      {/* Exit Route Selector */}
      <View style={styles.routeRow}>
        <TouchableOpacity
          style={[styles.routeBtn, exitRoute === "RBI_FINAL_MATURITY_OR_BUYBACK_WINDOW" && styles.routeBtnActive]}
          onPress={() => setExitRoute("RBI_FINAL_MATURITY_OR_BUYBACK_WINDOW")}
        >
          <Text
            style={[styles.routeText, exitRoute === "RBI_FINAL_MATURITY_OR_BUYBACK_WINDOW" && styles.routeTextActive]}
          >
            RBI Window / Maturity (100% Exempt)
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.routeBtn, exitRoute === "SECONDARY_STOCK_EXCHANGE_SALE" && styles.routeBtnActive]}
          onPress={() => setExitRoute("SECONDARY_STOCK_EXCHANGE_SALE")}
        >
          <Text
            style={[styles.routeText, exitRoute === "SECONDARY_STOCK_EXCHANGE_SALE" && styles.routeTextActive]}
          >
            Exchange Sale (LTCG @ 12.5%)
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Issue Price / Gram (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={issuePriceInput}
            onChangeText={setIssuePriceInput}
            placeholder="3119"
            placeholderTextColor="#71717A"
          />
        </View>

        <View style={styles.inputCol}>
          <Text style={styles.label}>Redemption Price / Gram (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={redemptionPriceInput}
            onChangeText={setRedemptionPriceInput}
            placeholder="7500"
            placeholderTextColor="#71717A"
          />
        </View>
      </View>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Total SGB Grams</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={gramsInput}
            onChangeText={setGramsInput}
            placeholder="100"
            placeholderTextColor="#71717A"
          />
        </View>

        <View style={styles.inputCol}>
          <Text style={styles.label}>Deceased Tenure (Yrs)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={deceasedTenureInput}
            onChangeText={setDeceasedTenureInput}
            placeholder="4"
            placeholderTextColor="#71717A"
          />
        </View>
      </View>

      <View style={styles.singleInputRow}>
        <Text style={styles.label}>Nominee Holding Tenure (Years)</Text>
        <TextInput
          style={styles.input}
          keyboardType="numeric"
          value={nomineeTenureInput}
          onChangeText={setNomineeTenureInput}
          placeholder="2"
          placeholderTextColor="#71717A"
        />
      </View>

      <View style={styles.kpiContainer}>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>Tacked Tenure (Sec 2(42A))</Text>
          <Text style={styles.kpiValueGreen}>{result.totalHoldingTenureYears.toFixed(1)} Years</Text>
          <Text style={styles.kpiSub}>LTCG Qualified Asset</Text>
        </View>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>Total Capital Gains</Text>
          <Text style={styles.kpiValue}>₹{result.grossCapitalGain.toLocaleString("en-IN")}</Text>
          <Text style={styles.kpiSub}>Realization: ₹{result.totalGrossRealization.toLocaleString("en-IN")}</Text>
        </View>
      </View>

      <View style={styles.kpiContainer}>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>Exempt Sec 47(viic)</Text>
          <Text style={styles.kpiValueGreen}>₹{result.exemptCapitalGainUnderSection47viic.toLocaleString("en-IN")}</Text>
          <Text style={styles.kpiSub}>
            {result.effectiveTaxRatePercent === 0 ? "100% Tax Immunity" : "Lost via Exchange"}
          </Text>
        </View>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>Tax Payable</Text>
          <Text style={result.capitalGainsTaxPayable > 0 ? styles.kpiValueRed : styles.kpiValueGreen}>
            ₹{result.capitalGainsTaxPayable.toLocaleString("en-IN")}
          </Text>
          <Text style={styles.kpiSub}>Tax Rate: {result.effectiveTaxRatePercent}%</Text>
        </View>
      </View>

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
    backgroundColor: "rgba(234, 179, 8, 0.15)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(234, 179, 8, 0.3)",
  },
  tagText: {
    color: "#FACC15",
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
  routeRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 12,
  },
  routeBtn: {
    flex: 1,
    backgroundColor: "#27272A",
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 6,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#3F3F46",
  },
  routeBtnActive: {
    backgroundColor: "rgba(234, 179, 8, 0.15)",
    borderColor: "#FACC15",
  },
  routeText: {
    color: "#A1A1AA",
    fontSize: 11,
    fontWeight: "600",
    textAlign: "center",
  },
  routeTextActive: {
    color: "#FACC15",
    fontWeight: "700",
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
