import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, Switch, TouchableOpacity } from "react-native";
import {
  calculateSection194sCryptoTds,
  SPECIFIED_PERSON_CRYPTO_THRESHOLD,
  NON_SPECIFIED_PERSON_CRYPTO_THRESHOLD,
} from "@/lib/section194sCryptoTdsRules";

export function Section194sCryptoTdsCard() {
  const [transferValueInput, setTransferValueInput] = useState<string>("75000");
  const [priorTransfersInput, setPriorTransfersInput] = useState<string>("0");
  const [costInput, setCostInput] = useState<string>("45000");
  const [isSpecifiedPerson, setIsSpecifiedPerson] = useState<boolean>(true);
  const [isCryptoSwap, setIsCryptoSwap] = useState<boolean>(false);
  const [hasSellerPan, setHasSellerPan] = useState<boolean>(true);

  const currentCryptoTransferValue = parseFloat(transferValueInput) || 0;
  const priorCryptoTransfersInFy = parseFloat(priorTransfersInput) || 0;
  const sellerAcquisitionCost = parseFloat(costInput) || 0;

  const result = calculateSection194sCryptoTds({
    isBuyerSpecifiedPerson: isSpecifiedPerson,
    currentCryptoTransferValue,
    priorCryptoTransfersInFy,
    isCryptoToCryptoOrInKind: isCryptoSwap,
    hasSellerValidPan: hasSellerPan,
    sellerAcquisitionCost,
  });

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 330 • SEC 194-S & 115BBH</Text>
        </View>
        <Text style={styles.headerSubtitle}>1% Crypto TDS</Text>
      </View>

      <Text style={styles.title}>Crypto & VDA 1% TDS Sentinel</Text>
      <Text style={styles.description}>
        1% TDS on transfer of Virtual Digital Assets (Bitcoin, Ethereum, NFTs). Statutory threshold is ₹50,000 for
        Specified Persons (Individuals) and ₹10,000 for Corporate/High-turnover traders. 30% flat tax under Section 115BBH.
      </Text>

      <View style={styles.inputsGrid}>
        <View style={styles.inputCol}>
          <Text style={styles.label}>Transfer Value (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={transferValueInput}
            onChangeText={setTransferValueInput}
            placeholder="75000"
            placeholderTextColor="#64748b"
          />
        </View>

        <View style={styles.inputCol}>
          <Text style={styles.label}>Seller Purchase Cost (₹)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={costInput}
            onChangeText={setCostInput}
            placeholder="45000"
            placeholderTextColor="#64748b"
          />
        </View>
      </View>

      <View style={styles.switchRow}>
        <View style={styles.switchCol}>
          <Text style={styles.switchLabel}>Buyer is Specified Person (Individual)?</Text>
          <Text style={styles.switchSublabel}>₹50,000 threshold for Individuals; ₹10,000 for Corporate</Text>
        </View>
        <Switch
          value={isSpecifiedPerson}
          onValueChange={setIsSpecifiedPerson}
          trackColor={{ false: "#334155", true: "#f59e0b" }}
          thumbColor="#ffffff"
        />
      </View>

      <View style={styles.switchRow}>
        <View style={styles.switchCol}>
          <Text style={styles.switchLabel}>Crypto-to-Crypto Token Swap?</Text>
          <Text style={styles.switchSublabel}>Dual-leg TDS applies to both parties under Circular 13/2022</Text>
        </View>
        <Switch
          value={isCryptoSwap}
          onValueChange={setIsCryptoSwap}
          trackColor={{ false: "#334155", true: "#ec4899" }}
          thumbColor="#ffffff"
        />
      </View>

      <View style={styles.switchRow}>
        <View style={styles.switchCol}>
          <Text style={styles.switchLabel}>Seller Furnished Valid PAN?</Text>
          <Text style={styles.switchSublabel}>20% penal TDS under Section 206AA if missing</Text>
        </View>
        <Switch
          value={hasSellerPan}
          onValueChange={setHasSellerPan}
          trackColor={{ false: "#334155", true: "#10b981" }}
          thumbColor="#ffffff"
        />
      </View>

      <View style={[styles.resultCard, result.isTdsApplicable ? styles.tdsActiveBg : styles.tdsExemptBg]}>
        <View style={styles.resultHeader}>
          <Text style={styles.resultStatus}>
            {result.isTdsApplicable ? `TDS REQUIRED @ ${result.tdsRatePercent}%` : "EXEMPT FROM SECTION 194-S TDS"}
          </Text>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>TDS Deducted (1%)</Text>
            <Text style={[styles.statValue, { color: result.tdsAmount > 0 ? "#f87171" : "#10b981" }]}>
              ₹{result.tdsAmount.toLocaleString("en-IN")}
            </Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Net Seller Bank Payout</Text>
            <Text style={[styles.statValue, { color: "#38bdf8" }]}>
              ₹{result.netPayoutToSeller.toLocaleString("en-IN")}
            </Text>
          </View>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Sec 115BBH 30% Tax Liability</Text>
            <Text style={[styles.statValue, { color: "#f59e0b" }]}>
              ₹{result.section115bbhEstimated30PercentTax.toLocaleString("en-IN")}
            </Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statLabel}>Applicable Threshold</Text>
            <Text style={[styles.statValue, { color: "#e2e8f0" }]}>
              ₹{result.applicableThreshold.toLocaleString("en-IN")}
            </Text>
          </View>
        </View>

        {result.isDualLegTdsRequired ? (
          <View style={styles.dualLegBox}>
            <Text style={styles.dualLegText}>
              ⚡ DUAL-LEG TDS ACTIVE: Both parties must deduct 1% TDS on the token swap valuation.
            </Text>
          </View>
        ) : null}

        <View style={styles.notesContainer}>
          {result.notes.map((note, idx) => (
            <Text key={idx} style={styles.noteItem}>
              • {note}
            </Text>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#1e293b",
    borderRadius: 16,
    padding: 20,
    marginVertical: 12,
    borderWidth: 1,
    borderColor: "#334155",
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  tag: {
    backgroundColor: "rgba(245, 158, 11, 0.15)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "rgba(245, 158, 11, 0.3)",
  },
  tagText: {
    color: "#f59e0b",
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  headerSubtitle: {
    color: "#94a3b8",
    fontSize: 12,
    fontWeight: "500",
  },
  title: {
    fontSize: 18,
    fontWeight: "700",
    color: "#f8fafc",
    marginBottom: 6,
  },
  description: {
    fontSize: 13,
    color: "#94a3b8",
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
    fontSize: 12,
    fontWeight: "600",
    color: "#cbd5e1",
    marginBottom: 6,
  },
  input: {
    backgroundColor: "#0f172a",
    borderWidth: 1,
    borderColor: "#334155",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    color: "#f8fafc",
    fontSize: 14,
  },
  switchRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 10,
    borderTopWidth: 1,
    borderColor: "#334155",
  },
  switchCol: {
    flex: 1,
    paddingRight: 10,
  },
  switchLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: "#f1f5f9",
  },
  switchSublabel: {
    fontSize: 11,
    color: "#64748b",
    marginTop: 2,
  },
  resultCard: {
    borderRadius: 12,
    padding: 16,
    marginTop: 16,
    borderWidth: 1,
  },
  tdsActiveBg: {
    backgroundColor: "rgba(239, 68, 68, 0.08)",
    borderColor: "rgba(239, 68, 68, 0.3)",
  },
  tdsExemptBg: {
    backgroundColor: "rgba(16, 185, 129, 0.08)",
    borderColor: "rgba(16, 185, 129, 0.3)",
  },
  resultHeader: {
    marginBottom: 12,
  },
  resultStatus: {
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 0.5,
    color: "#f8fafc",
  },
  statsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  statBox: {
    flex: 1,
  },
  statLabel: {
    fontSize: 11,
    color: "#94a3b8",
    marginBottom: 2,
  },
  statValue: {
    fontSize: 18,
    fontWeight: "700",
  },
  dualLegBox: {
    backgroundColor: "rgba(236, 72, 153, 0.15)",
    padding: 10,
    borderRadius: 8,
    marginBottom: 10,
  },
  dualLegText: {
    color: "#f472b6",
    fontSize: 12,
    fontWeight: "600",
    lineHeight: 16,
  },
  notesContainer: {
    borderTopWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    paddingTop: 8,
  },
  noteItem: {
    fontSize: 12,
    color: "#cbd5e1",
    lineHeight: 18,
    marginTop: 2,
  },
});
