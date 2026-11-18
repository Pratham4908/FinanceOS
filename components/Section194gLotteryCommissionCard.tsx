import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, Switch, TouchableOpacity } from "react-native";
import {
  evaluateSection194gLotteryTds,
  SEC_194G_STATUTORY_THRESHOLD,
  SEC_194G_OLD_RATE,
  SEC_194G_BUDGET_2024_NEW_RATE,
} from "@/lib/section194gLotteryCommissionRules";

export function Section194gLotteryCommissionCard() {
  const [agentName, setAgentName] = useState<string>("State Lottery Agency");
  const [commissionInput, setCommissionInput] = useState<string>("50000");
  const [priorInput, setPriorInput] = useState<string>("0");
  const [isPostOct2024, setIsPostOct2024] = useState<boolean>(true);
  const [isTicketWinning, setIsTicketWinning] = useState<boolean>(false);
  const [hasValidPan, setHasValidPan] = useState<boolean>(true);

  const commission = parseFloat(commissionInput) || 0;
  const prior = parseFloat(priorInput) || 0;

  const result = evaluateSection194gLotteryTds({
    agentName,
    commissionAmountToCredit: commission,
    priorCommissionPaidInFy: prior,
    paymentDateIso: isPostOct2024 ? "2024-11-01" : "2024-06-01",
    isPrizeWinningOfTicketHolder: isTicketWinning,
    hasValidAgentPan: hasValidPan,
  });

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 314 • SEC 194G</Text>
        </View>
        <Text style={styles.headerSubtitle}>Budget 2024 Reduced 2% Rate</Text>
      </View>

      <Text style={styles.title}>Lottery Commission &amp; Stockist TDS</Text>
      <Text style={styles.description}>
        Tracks Section 194G withholding on lottery distribution, stocking, and agency commissions.
        Budget 2024 reduced the rate from 5% to 2% (w.e.f. 1 Oct 2024) above the ₹15,000 threshold.
      </Text>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Agent / Agency Name</Text>
          <TextInput
            style={styles.input}
            value={agentName}
            onChangeText={setAgentName}
            placeholder="State Lottery Agency"
            placeholderTextColor="#64748b"
          />
        </View>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Commission to Credit (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={commissionInput}
            onChangeText={setCommissionInput}
            placeholder="50000"
            placeholderTextColor="#64748b"
          />
        </View>
      </View>

      <View style={styles.toggleRow}>
        <Text style={styles.toggleLabel}>Payment on/after 1 Oct 2024 (2% rate):</Text>
        <Switch
          value={isPostOct2024}
          onValueChange={setIsPostOct2024}
          thumbColor={isPostOct2024 ? "#38bdf8" : "#94a3b8"}
        />
      </View>

      <View style={styles.toggleRow}>
        <Text style={styles.toggleLabel}>Ticket Holder Winning (Covered u/s 194B @ 30%):</Text>
        <Switch
          value={isTicketWinning}
          onValueChange={setIsTicketWinning}
          thumbColor={isTicketWinning ? "#f59e0b" : "#94a3b8"}
        />
      </View>

      <View style={styles.toggleRow}>
        <Text style={styles.toggleLabel}>Valid Agent PAN Quoted:</Text>
        <Switch
          value={hasValidPan}
          onValueChange={setHasValidPan}
          thumbColor={hasValidPan ? "#34d399" : "#ef4444"}
        />
      </View>

      <View style={styles.resultBox}>
        <View style={styles.resHeaderRow}>
          <Text style={styles.resHeaderTitle}>Withholding Result:</Text>
          <Text
            style={[
              styles.rateBadge,
              result.isTdsApplicable ? styles.badgeDeduct : styles.badgeExempt,
            ]}
          >
            {result.isTdsApplicable
              ? `DEDUCT @ ${result.applicableTdsRatePercent}%`
              : "0% NIL EXEMPT"}
          </Text>
        </View>

        <View style={styles.statRow}>
          <Text style={styles.statLabel}>TDS Amount:</Text>
          <Text style={result.isTdsApplicable ? styles.valRed : styles.valGreen}>
            ₹{result.tdsAmount.toLocaleString("en-IN")}
          </Text>
        </View>

        <View style={styles.statRow}>
          <Text style={styles.statLabel}>Net Disbursal to Agent:</Text>
          <Text style={styles.valWhite}>
            ₹{result.netPayableToAgent.toLocaleString("en-IN")}
          </Text>
        </View>

        <View style={[styles.statRow, styles.divider]}>
          <Text style={styles.statLabel}>Cumulative FY Commission:</Text>
          <Text style={styles.valBlue}>
            ₹{result.cumulativeFyCommission.toLocaleString("en-IN")} (Threshold: ₹
            {SEC_194G_STATUTORY_THRESHOLD.toLocaleString("en-IN")})
          </Text>
        </View>
      </View>

      <View style={styles.provisionsBox}>
        {result.statutoryProvisions.map((item, idx) => (
          <Text key={idx} style={styles.provisionText}>
            • {item}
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
    backgroundColor: "#7c2d12",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  tagText: {
    color: "#fdba74",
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
  valWhite: {
    fontSize: 13,
    color: "#f8fafc",
    fontWeight: "700",
  },
  valBlue: {
    fontSize: 12,
    color: "#38bdf8",
    fontWeight: "600",
  },
  provisionsBox: {
    backgroundColor: "#090d16",
    borderRadius: 8,
    padding: 8,
  },
  provisionText: {
    color: "#cbd5e1",
    fontSize: 11,
    lineHeight: 15,
    marginVertical: 1,
  },
});

