import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from "react-native";
import {
  calculatePomisMonthlyIncome,
  PomisAccountType,
  POMIS_SINGLE_CAP,
  POMIS_JOINT_CAP,
  POMIS_CURRENT_ANNUAL_INTEREST_RATE,
} from "@/lib/pomisMonthlyIncomeRules";

export function PomisMonthlyIncomeCard() {
  const [accountType, setAccountType] = useState<PomisAccountType>("JOINT");
  const [depositInput, setDepositInput] = useState<string>("1500000");
  const [holdingMonthsInput, setHoldingMonthsInput] = useState<string>("36");
  const [jointHolders, setJointHolders] = useState<number>(2);

  const deposit = parseFloat(depositInput) || 0;
  const holdingMonths = parseInt(holdingMonthsInput, 10) || 0;

  const result = calculatePomisMonthlyIncome({
    depositAmount: deposit,
    accountType,
    numberOfJointHolders: jointHolders,
    holdingMonthsElapsed: holdingMonths,
  });

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 288 • POMIS (INDIA POST)</Text>
        </View>
        <Text style={styles.headerSubtitle}>{POMIS_CURRENT_ANNUAL_INTEREST_RATE}% Monthly Yield</Text>
      </View>

      <Text style={styles.title}>Post Office Monthly Income Scheme</Text>
      <Text style={styles.description}>
        Budget 2023 enhanced limits: ₹9L Single / ₹15L Joint (up to 3 adults). Computes guaranteed monthly
        cash flow and premature exit penalties (1% or 2%).
      </Text>

      <View style={styles.tabRow}>
        <TouchableOpacity
          style={[styles.tabBtn, accountType === "SINGLE" && styles.tabBtnActive]}
          onPress={() => {
            setAccountType("SINGLE");
            if (deposit > POMIS_SINGLE_CAP) setDepositInput(POMIS_SINGLE_CAP.toString());
          }}
        >
          <Text style={[styles.tabBtnText, accountType === "SINGLE" && styles.tabBtnTextActive]}>
            Single (Max ₹9L)
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabBtn, accountType === "JOINT" && styles.tabBtnActive]}
          onPress={() => setAccountType("JOINT")}
        >
          <Text style={[styles.tabBtnText, accountType === "JOINT" && styles.tabBtnTextActive]}>
            Joint (Max ₹15L)
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Deposit Amount (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={depositInput}
            onChangeText={setDepositInput}
            placeholder="1500000"
            placeholderTextColor="#64748b"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Months Elapsed (0-60)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={holdingMonthsInput}
            onChangeText={setHoldingMonthsInput}
            placeholder="36"
            placeholderTextColor="#64748b"
          />
        </View>
      </View>

      {accountType === "JOINT" && (
        <View style={styles.holdersRow}>
          <Text style={styles.label}>Joint Holders: </Text>
          {[2, 3].map((num) => (
            <TouchableOpacity
              key={num}
              style={[styles.holderChip, jointHolders === num && styles.holderChipActive]}
              onPress={() => setJointHolders(num)}
            >
              <Text
                style={[
                  styles.holderChipText,
                  jointHolders === num && styles.holderChipTextActive,
                ]}
              >
                {num} Holders
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      <View style={styles.payoutHighlightBox}>
        <Text style={styles.payoutLabel}>GUARANTEED MONTHLY PAYOUT</Text>
        <Text style={styles.payoutValue}>₹{result.monthlyInterestPayout.toLocaleString("en-IN")}</Text>
        <Text style={styles.payoutSub}>
          Annual Payout: ₹{result.annualInterestPayout.toLocaleString("en-IN")} • 5-Yr Cumulative: ₹
          {result.totalFiveYearInterest.toLocaleString("en-IN")}
        </Text>
        {accountType === "JOINT" && (
          <Text style={styles.perHolderText}>
            Per Holder: ₹{result.perHolderMonthlyPayout.toLocaleString("en-IN")}/mo (Deposit share: ₹
            {result.perHolderShareDeposit.toLocaleString("en-IN")})
          </Text>
        )}
      </View>

      <View style={styles.exitBox}>
        <View style={styles.exitHeaderRow}>
          <Text style={styles.exitTitle}>Premature Exit at Month {holdingMonths}:</Text>
          <Text
            style={[
              styles.exitBadge,
              result.prematureExitStatus.canWithdraw ? styles.badgePermitted : styles.badgeLocked,
            ]}
          >
            {result.prematureExitStatus.canWithdraw ? "WITHDRAWABLE" : "LOCKED"}
          </Text>
        </View>
        <Text style={styles.exitExplanation}>{result.prematureExitStatus.ruleExplanation}</Text>
        {result.prematureExitStatus.canWithdraw && (
          <View style={styles.penaltyDetails}>
            <Text style={styles.penaltyText}>
              Penalty: {result.prematureExitStatus.penaltyPercent}% (₹
              {result.prematureExitStatus.penaltyAmount.toLocaleString("en-IN")})
            </Text>
            <Text style={styles.netReturnText}>
              Net Principal Refund: ₹
              {result.prematureExitStatus.netPrincipalReturned.toLocaleString("en-IN")}
            </Text>
          </View>
        )}
      </View>

      <View style={styles.taxNoticeBox}>
        <Text style={styles.taxNoticeText}>⚖️ {result.taxNotice}</Text>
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
    backgroundColor: "#831843",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  tagText: {
    color: "#f472b6",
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
    marginBottom: 12,
  },
  tabRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 10,
  },
  tabBtn: {
    flex: 1,
    backgroundColor: "#1e293b",
    paddingVertical: 7,
    borderRadius: 8,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#334155",
  },
  tabBtnActive: {
    backgroundColor: "#be185d",
    borderColor: "#f472b6",
  },
  tabBtnText: {
    fontSize: 12,
    color: "#94a3b8",
    fontWeight: "600",
  },
  tabBtnTextActive: {
    color: "#ffffff",
    fontWeight: "700",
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
  holdersRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 10,
  },
  holderChip: {
    backgroundColor: "#1e293b",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#334155",
  },
  holderChipActive: {
    backgroundColor: "#0284c7",
    borderColor: "#38bdf8",
  },
  holderChipText: {
    color: "#94a3b8",
    fontSize: 11,
    fontWeight: "600",
  },
  holderChipTextActive: {
    color: "#ffffff",
    fontWeight: "700",
  },
  payoutHighlightBox: {
    backgroundColor: "#1e293b",
    borderRadius: 10,
    padding: 12,
    alignItems: "center",
    marginVertical: 8,
    borderLeftWidth: 4,
    borderLeftColor: "#f472b6",
  },
  payoutLabel: {
    color: "#94a3b8",
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 0.8,
  },
  payoutValue: {
    color: "#f472b6",
    fontSize: 24,
    fontWeight: "800",
    marginVertical: 4,
  },
  payoutSub: {
    color: "#cbd5e1",
    fontSize: 11,
  },
  perHolderText: {
    color: "#38bdf8",
    fontSize: 11,
    marginTop: 4,
    fontWeight: "600",
  },
  exitBox: {
    backgroundColor: "#182234",
    borderRadius: 8,
    padding: 10,
    marginBottom: 8,
  },
  exitHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  exitTitle: {
    color: "#f8fafc",
    fontSize: 12,
    fontWeight: "600",
  },
  exitBadge: {
    fontSize: 10,
    fontWeight: "800",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  badgePermitted: {
    backgroundColor: "#065f46",
    color: "#6ee7b7",
  },
  badgeLocked: {
    backgroundColor: "#7f1d1d",
    color: "#fca5a5",
  },
  exitExplanation: {
    color: "#94a3b8",
    fontSize: 11,
    lineHeight: 15,
  },
  penaltyDetails: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 6,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: "#334155",
  },
  penaltyText: {
    color: "#f87171",
    fontSize: 11,
    fontWeight: "600",
  },
  netReturnText: {
    color: "#4ade80",
    fontSize: 11,
    fontWeight: "700",
  },
  taxNoticeBox: {
    backgroundColor: "#090d16",
    borderRadius: 6,
    padding: 8,
  },
  taxNoticeText: {
    color: "#cbd5e1",
    fontSize: 11,
    lineHeight: 15,
  },
});

