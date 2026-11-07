import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, Switch, TouchableOpacity } from "react-native";
import { evaluateApyEnrollment, ApyPensionTier } from "@/lib/apyPensionTiersRules";

export function ApyPensionTiersCard() {
  const [entryAgeInput, setEntryAgeInput] = useState<string>("25");
  const [tier, setTier] = useState<ApyPensionTier>(5000);
  const [isTaxPayer, setIsTaxPayer] = useState<boolean>(false);
  const [postOct2022, setPostOct2022] = useState<boolean>(true);

  const age = parseInt(entryAgeInput, 10) || 18;

  const result = evaluateApyEnrollment({
    entryAgeYears: age,
    targetPensionTier: tier,
    isIncomeTaxPayer: isTaxPayer,
    joinedOnOrAfterOct2022: postOct2022,
  });

  const tiers: ApyPensionTier[] = [1000, 2000, 3000, 4000, 5000];

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 295 • ATAL PENSION YOJANA</Text>
        </View>
        <Text style={styles.headerSubtitle}>Guaranteed Lifelong Pension</Text>
      </View>

      <Text style={styles.title}>APY Sovereign Pension & Tax-Payer Sentinel</Text>
      <Text style={styles.description}>
        Government guaranteed pension from age 60 (₹1k-₹5k/mo) + spouse lifelong pension + return of
        corpus (up to ₹8.5L) to nominee. Enforces Oct 1, 2022 tax-payer disqualification rules.
      </Text>

      <View style={styles.tierSelector}>
        <Text style={styles.label}>Select Monthly Pension Tier: </Text>
        <View style={styles.tierChips}>
          {tiers.map((t) => (
            <TouchableOpacity
              key={t}
              style={[styles.tierChip, tier === t && styles.tierChipActive]}
              onPress={() => setTier(t)}
            >
              <Text style={[styles.tierChipText, tier === t && styles.tierChipTextActive]}>
                ₹{t / 1000}k/mo
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={styles.inputRow}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Entry Age (18 to 40)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={entryAgeInput}
            onChangeText={setEntryAgeInput}
            placeholder="25"
            placeholderTextColor="#64748b"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Years to Age 60</Text>
          <View style={styles.readOnlyBox}>
            <Text style={styles.readOnlyText}>{result.yearsOfContributionUntilAge60} years</Text>
          </View>
        </View>
      </View>

      <View style={styles.toggleRow}>
        <Text style={styles.toggleLabel}>Income-Tax Payer (ITR filer / taxable income):</Text>
        <Switch
          value={isTaxPayer}
          onValueChange={setIsTaxPayer}
          thumbColor={isTaxPayer ? "#ef4444" : "#94a3b8"}
        />
      </View>

      <View style={styles.toggleRow}>
        <Text style={styles.toggleLabel}>Joined On / After Oct 1, 2022:</Text>
        <Switch
          value={postOct2022}
          onValueChange={setPostOct2022}
          thumbColor={postOct2022 ? "#38bdf8" : "#94a3b8"}
        />
      </View>

      <View style={styles.payoutHighlight}>
        <View style={styles.payoutCol}>
          <Text style={styles.payoutSmall}>MONTHLY CONTRIBUTION</Text>
          <Text style={result.isEligibleToJoin ? styles.payoutValGreen : styles.payoutValRed}>
            ₹{result.monthlyContributionAmount.toLocaleString("en-IN")}/mo
          </Text>
          <Text style={styles.payoutSub}>
            Annual: ₹{result.annualContributionAmount.toLocaleString("en-IN")}
          </Text>
        </View>

        <View style={styles.payoutCol}>
          <Text style={styles.payoutSmall}>NOMINEE CORPUS RETURN</Text>
          <Text style={styles.payoutValBlue}>
            ₹{result.indicativeNomineeCorpusReturn.toLocaleString("en-IN")}
          </Text>
          <Text style={styles.payoutSub}>Returned on death of both</Text>
        </View>
      </View>

      {result.disqualificationNotice && (
        <View style={styles.disqualBox}>
          <Text style={styles.disqualText}>⚠️ {result.disqualificationNotice}</Text>
        </View>
      )}

      <View style={styles.guaranteeBox}>
        {result.sovereignGuarantees.map((g, idx) => (
          <Text key={idx} style={styles.guaranteeText}>
            🛡️ {g}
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
    backgroundColor: "#065f46",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  tagText: {
    color: "#34d399",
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
  tierSelector: {
    marginBottom: 8,
  },
  label: {
    fontSize: 11,
    color: "#94a3b8",
    marginBottom: 4,
    fontWeight: "600",
  },
  tierChips: {
    flexDirection: "row",
    gap: 6,
  },
  tierChip: {
    flex: 1,
    backgroundColor: "#1e293b",
    paddingVertical: 6,
    borderRadius: 6,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#334155",
  },
  tierChipActive: {
    backgroundColor: "#059669",
    borderColor: "#34d399",
  },
  tierChipText: {
    fontSize: 11,
    color: "#94a3b8",
    fontWeight: "600",
  },
  tierChipTextActive: {
    color: "#ffffff",
    fontWeight: "700",
  },
  inputRow: {
    flexDirection: "row",
    gap: 12,
    marginVertical: 8,
  },
  inputCol: {
    flex: 1,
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
  readOnlyBox: {
    backgroundColor: "#182234",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: "#334155",
  },
  readOnlyText: {
    color: "#38bdf8",
    fontSize: 13,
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
    flex: 1,
    paddingRight: 6,
  },
  payoutHighlight: {
    flexDirection: "row",
    backgroundColor: "#1e293b",
    borderRadius: 10,
    padding: 12,
    marginVertical: 8,
    gap: 10,
  },
  payoutCol: {
    flex: 1,
    alignItems: "center",
  },
  payoutSmall: {
    fontSize: 9,
    color: "#94a3b8",
    fontWeight: "700",
    letterSpacing: 0.6,
  },
  payoutValGreen: {
    fontSize: 18,
    color: "#4ade80",
    fontWeight: "800",
    marginVertical: 2,
  },
  payoutValRed: {
    fontSize: 18,
    color: "#f87171",
    fontWeight: "800",
    marginVertical: 2,
  },
  payoutValBlue: {
    fontSize: 18,
    color: "#38bdf8",
    fontWeight: "800",
    marginVertical: 2,
  },
  payoutSub: {
    fontSize: 10,
    color: "#cbd5e1",
  },
  disqualBox: {
    backgroundColor: "#7f1d1d",
    borderRadius: 8,
    padding: 8,
    marginBottom: 8,
  },
  disqualText: {
    color: "#fca5a5",
    fontSize: 11,
    lineHeight: 15,
  },
  guaranteeBox: {
    backgroundColor: "#090d16",
    borderRadius: 8,
    padding: 8,
  },
  guaranteeText: {
    color: "#cbd5e1",
    fontSize: 11,
    lineHeight: 15,
    marginVertical: 2,
  },
});

