import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, Switch } from "react-native";
import {
  calculateSection10_10dExemption,
  LifeInsurancePolicyProfile,
} from "@/lib/section10_10dLipCapRules";

export function Section10_10dLipCapCard() {
  const [premium1Input, setPremium1Input] = useState<string>("300000"); // 3 Lakhs
  const [maturity1Input, setMaturity1Input] = useState<string>("5000000"); // 50 Lakhs
  const [premium2Input, setPremium2Input] = useState<string>("200000"); // 2 Lakhs
  const [maturity2Input, setMaturity2Input] = useState<string>("3500000"); // 35 Lakhs
  const [premium3Input, setPremium3Input] = useState<string>("250000"); // 2.5 Lakhs (Breaches 5L cap)
  const [maturity3Input, setMaturity3Input] = useState<string>("4000000"); // 40 Lakhs
  const [isDeathClaim, setIsDeathClaim] = useState<boolean>(false);

  const p1 = parseFloat(premium1Input) || 0;
  const m1 = parseFloat(maturity1Input) || 0;
  const p2 = parseFloat(premium2Input) || 0;
  const m2 = parseFloat(maturity2Input) || 0;
  const p3 = parseFloat(premium3Input) || 0;
  const m3 = parseFloat(maturity3Input) || 0;

  const policies: LifeInsurancePolicyProfile[] = [
    {
      policyNumber: "POL-01 (Guaranteed)",
      issueDateIsOnOrAfterApril1_2023: true,
      annualPremium: p1,
      tenureYears: 10,
      expectedMaturityPayout: m1,
      isDeathClaim,
    },
    {
      policyNumber: "POL-02 (Endowment)",
      issueDateIsOnOrAfterApril1_2023: true,
      annualPremium: p2,
      tenureYears: 10,
      expectedMaturityPayout: m2,
      isDeathClaim,
    },
    {
      policyNumber: "POL-03 (Money Back)",
      issueDateIsOnOrAfterApril1_2023: true,
      annualPremium: p3,
      tenureYears: 10,
      expectedMaturityPayout: m3,
      isDeathClaim,
    },
  ];

  const result = calculateSection10_10dExemption({
    policies,
    taxpayerMarginalTaxRatePercent: 30,
  });

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 351 • SEC 10(10D) &amp; RULE 8AD</Text>
        </View>
        <Text style={styles.headerSubtitle}>₹5L Life Insurance Cap</Text>
      </View>

      <Text style={styles.title}>Sec 10(10D) Life Insurance ₹5L Premium Cap Sentinel</Text>
      <Text style={styles.description}>
        Finance Act 2023 &amp; Rule 8AD optimization engine: Traditional policies issued post-01.04.2023 with aggregate annual premium
        &gt; ₹5 Lakhs lose maturity tax exemption. Death claims remain 100% tax-free under statutory proviso.
      </Text>

      <View style={styles.singleToggleRow}>
        <Text style={styles.toggleLabel}>Is Death Claim Payout (100% Exemption Proviso)</Text>
        <Switch
          value={isDeathClaim}
          onValueChange={setIsDeathClaim}
          trackColor={{ false: "#27272A", true: "#059669" }}
          thumbColor={isDeathClaim ? "#34D399" : "#A1A1AA"}
        />
      </View>

      {/* Policy 1 & 2 */}
      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Policy 1 Annual Premium (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={premium1Input}
            onChangeText={setPremium1Input}
            placeholder="300000"
            placeholderTextColor="#71717A"
          />
        </View>

        <View style={styles.inputCol}>
          <Text style={styles.label}>Policy 1 Maturity (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={maturity1Input}
            onChangeText={setMaturity1Input}
            placeholder="5000000"
            placeholderTextColor="#71717A"
          />
        </View>
      </View>

      {/* Policy 2 */}
      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Policy 2 Annual Premium (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={premium2Input}
            onChangeText={setPremium2Input}
            placeholder="200000"
            placeholderTextColor="#71717A"
          />
        </View>

        <View style={styles.inputCol}>
          <Text style={styles.label}>Policy 2 Maturity (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={maturity2Input}
            onChangeText={setMaturity2Input}
            placeholder="3500000"
            placeholderTextColor="#71717A"
          />
        </View>
      </View>

      {/* Policy 3 (Overflow) */}
      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Policy 3 Annual Premium (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={premium3Input}
            onChangeText={setPremium3Input}
            placeholder="250000"
            placeholderTextColor="#71717A"
          />
        </View>

        <View style={styles.inputCol}>
          <Text style={styles.label}>Policy 3 Maturity (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={maturity3Input}
            onChangeText={setMaturity3Input}
            placeholder="4000000"
            placeholderTextColor="#71717A"
          />
        </View>
      </View>

      <View style={styles.kpiContainer}>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>Aggregate Annual Premium</Text>
          <Text style={result.isAggregatePremiumOver5Lakhs ? styles.kpiValueRed : styles.kpiValueGreen}>
            ₹{result.aggregatePost2023AnnualPremium.toLocaleString("en-IN")}
          </Text>
          <Text style={styles.kpiSub}>
            {result.isAggregatePremiumOver5Lakhs ? "Over ₹5 Lakh Ceiling" : "Within ₹5L Threshold"}
          </Text>
        </View>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>100% Tax-Free Maturity</Text>
          <Text style={styles.kpiValueGreen}>₹{result.totalExemptMaturityProceeds.toLocaleString("en-IN")}</Text>
          <Text style={styles.kpiSub}>Rule 8AD Shielded</Text>
        </View>
      </View>

      <View style={styles.kpiContainer}>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>Taxable Net Gain</Text>
          <Text style={result.netTaxableIncomeUnderOtherSources > 0 ? styles.kpiValueRed : styles.kpiValueGreen}>
            ₹{result.netTaxableIncomeUnderOtherSources.toLocaleString("en-IN")}
          </Text>
          <Text style={styles.kpiSub}>Maturity minus Premiums</Text>
        </View>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>Tax Payable (30%)</Text>
          <Text style={result.totalTaxLiabilityOnMaturity > 0 ? styles.kpiValueRed : styles.kpiValueGreen}>
            ₹{result.totalTaxLiabilityOnMaturity.toLocaleString("en-IN")}
          </Text>
          <Text style={styles.kpiSub}>Income from Other Sources</Text>
        </View>
      </View>

      {/* Evaluated policies list */}
      <View style={styles.policyListBox}>
        <Text style={styles.policyListTitle}>Rule 8AD Policy By Policy Resolution</Text>
        {result.evaluatedPolicies.map((pol, idx) => (
          <View key={idx} style={styles.policyRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.polName}>{pol.policyNumber} (₹{(pol.annualPremium / 1000).toFixed(0)}k/yr)</Text>
              <Text style={styles.polDesc}>{pol.exemptionReason}</Text>
            </View>
            <Text style={pol.is100PercentExempt ? styles.polTaxFree : styles.polTaxable}>
              {pol.is100PercentExempt ? "100% EXEMPT" : `TAX: ₹${pol.taxPayable.toLocaleString("en-IN")}`}
            </Text>
          </View>
        ))}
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
    backgroundColor: "rgba(147, 51, 234, 0.15)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(147, 51, 234, 0.3)",
  },
  tagText: {
    color: "#C084FC",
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
  singleToggleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#27272A",
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
  },
  toggleLabel: {
    color: "#E4E4E7",
    fontSize: 13,
    fontWeight: "500",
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
  policyListBox: {
    backgroundColor: "#27272A",
    borderRadius: 10,
    padding: 12,
    marginVertical: 8,
  },
  policyListTitle: {
    color: "#FAFAFA",
    fontSize: 12,
    fontWeight: "600",
    marginBottom: 8,
  },
  policyRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: "#3F3F46",
  },
  polName: {
    color: "#FAFAFA",
    fontSize: 12,
    fontWeight: "600",
  },
  polDesc: {
    color: "#A1A1AA",
    fontSize: 10,
    marginTop: 2,
  },
  polTaxFree: {
    color: "#34D399",
    fontSize: 11,
    fontWeight: "700",
  },
  polTaxable: {
    color: "#F87171",
    fontSize: 11,
    fontWeight: "700",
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
