import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, Switch, TouchableOpacity } from "react-native";
import {
  calculateScssDemiseClaimStatus,
  ClaimantCategory,
} from "@/lib/scssDemiseContinuationRules";

export function ScssDemiseContinuationCard() {
  const [depositInput, setDepositInput] = useState<string>("3000000"); // 30 Lakhs
  const [claimantAgeInput, setClaimantAgeInput] = useState<string>("62");
  const [daysPreInput, setDaysPreInput] = useState<string>("365");
  const [daysPostInput, setDaysPostInput] = useState<string>("45");
  const [category, setCategory] = useState<ClaimantCategory>("SPOUSE_JOINT_OR_NOMINEE");
  const [spouseWishesContinue, setSpouseWishesContinue] = useState<boolean>(true);
  const [isDefenseCivilianRetired, setIsDefenseCivilianRetired] = useState<boolean>(false);

  const principalDeposit = parseFloat(depositInput) || 0;
  const claimantAge = parseInt(claimantAgeInput, 10) || 62;
  const daysHeldBeforeDemise = parseInt(daysPreInput, 10) || 365;
  const daysBetweenDemiseAndFinalClaim = parseInt(daysPostInput, 10) || 45;

  const result = calculateScssDemiseClaimStatus({
    principalDeposit,
    claimantCategory: category,
    claimantAge,
    isClaimantRetiredCivilianOrDefense: isDefenseCivilianRetired,
    spouseWishesToContinueAccount: spouseWishesContinue,
    daysHeldBeforeDemise,
    daysBetweenDemiseAndFinalClaim,
  });

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 346 • SCSS DEMISE</Text>
        </View>
        <Text style={styles.headerSubtitle}>Joint Continuation & Exit</Text>
      </View>

      <Text style={styles.title}>SCSS Demise Joint Account Continuation & Waiver</Text>
      <Text style={styles.description}>
        Rule 4 statutory continuity: Spouse (age 60+, or 55+ defense) can continue SCSS account at 8.2% till maturity. Non-spouse
        claimants receive full principal with ZERO premature penalty under G.S.R. 820(E).
      </Text>

      {/* Claimant Type */}
      <View style={styles.categoryRow}>
        <TouchableOpacity
          style={[styles.categoryBtn, category === "SPOUSE_JOINT_OR_NOMINEE" && styles.categoryBtnActive]}
          onPress={() => setCategory("SPOUSE_JOINT_OR_NOMINEE")}
        >
          <Text style={[styles.categoryText, category === "SPOUSE_JOINT_OR_NOMINEE" && styles.categoryTextActive]}>
            Spouse (Joint / Nominee)
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.categoryBtn, category === "NON_SPOUSE_LEGAL_HEIR_OR_NOMINEE" && styles.categoryBtnActive]}
          onPress={() => setCategory("NON_SPOUSE_LEGAL_HEIR_OR_NOMINEE")}
        >
          <Text style={[styles.categoryText, category === "NON_SPOUSE_LEGAL_HEIR_OR_NOMINEE" && styles.categoryTextActive]}>
            Non-Spouse Nominee / Heir
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>SCSS Deposit (₹ Max 30L)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={depositInput}
            onChangeText={setDepositInput}
            placeholder="3000000"
            placeholderTextColor="#71717A"
          />
        </View>

        <View style={styles.inputCol}>
          <Text style={styles.label}>Claimant Age (Yrs)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={claimantAgeInput}
            onChangeText={setClaimantAgeInput}
            placeholder="62"
            placeholderTextColor="#71717A"
          />
        </View>
      </View>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Pre-Demise Days</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={daysPreInput}
            onChangeText={setDaysPreInput}
            placeholder="365"
            placeholderTextColor="#71717A"
          />
        </View>

        <View style={styles.inputCol}>
          <Text style={styles.label}>Post-Demise Settlement Days</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={daysPostInput}
            onChangeText={setDaysPostInput}
            placeholder="45"
            placeholderTextColor="#71717A"
          />
        </View>
      </View>

      {category === "SPOUSE_JOINT_OR_NOMINEE" && (
        <View style={styles.toggleRow}>
          <View style={styles.toggleItem}>
            <Text style={styles.toggleLabel}>Spouse Elects to Continue Account</Text>
            <Switch
              value={spouseWishesContinue}
              onValueChange={setSpouseWishesContinue}
              trackColor={{ false: "#27272A", true: "#059669" }}
              thumbColor={spouseWishesContinue ? "#34D399" : "#A1A1AA"}
            />
          </View>
        </View>
      )}

      <View style={styles.kpiContainer}>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>Status Outcome</Text>
          <Text style={result.canSpouseContinueAccount ? styles.kpiValueGreen : styles.kpiValue}>
            {result.canSpouseContinueAccount ? "ACCOUNT CONTINUED" : "CLAIM REFUNDED"}
          </Text>
          <Text style={styles.kpiSub}>{result.statusHeadline}</Text>
        </View>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>Premature Penalty</Text>
          <Text style={styles.kpiValueGreen}>₹0 WAIVED</Text>
          <Text style={styles.kpiSub}>Saved ₹{result.penaltySavingsComparedToVoluntaryPrematureExit.toLocaleString("en-IN")}</Text>
        </View>
      </View>

      <View style={styles.kpiContainer}>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>SCSS Pre-Demise Interest (8.2%)</Text>
          <Text style={styles.kpiValueGreen}>₹{result.interestPaidAtScssRate.toLocaleString("en-IN")}</Text>
          <Text style={styles.kpiSub}>Full Contractual Rate</Text>
        </View>
        <View style={styles.kpiBox}>
          <Text style={styles.kpiLabel}>Post-Demise POSA Interest (4%)</Text>
          <Text style={styles.kpiValue}>₹{result.postDemiseInterestAtPosaRate.toLocaleString("en-IN")}</Text>
          <Text style={styles.kpiSub}>Up to Final Settlement</Text>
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
  categoryRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 12,
  },
  categoryBtn: {
    flex: 1,
    backgroundColor: "#27272A",
    borderRadius: 8,
    paddingVertical: 8,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#3F3F46",
  },
  categoryBtnActive: {
    backgroundColor: "rgba(16, 185, 129, 0.15)",
    borderColor: "#10B981",
  },
  categoryText: {
    color: "#A1A1AA",
    fontSize: 11,
    fontWeight: "600",
  },
  categoryTextActive: {
    color: "#10B981",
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
    backgroundColor: "#27272A",
    borderRadius: 10,
    padding: 12,
    marginVertical: 6,
  },
  toggleItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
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
