import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, Switch, TouchableOpacity } from "react-native";
import {
  calculateSection194ldFiiWithholding,
  FpiDebtCategory,
} from "@/lib/section194ldFiiBondTdsRules";

export function Section194ldFiiBondCard() {
  const [interestInput, setInterestInput] = useState<string>("5000000"); // ₹50 Lakhs
  const [isFpi, setIsFpi] = useState<boolean>(true);
  const [hasTrcOrPan, setHasTrcOrPan] = useState<boolean>(true);
  const [debtCategory, setDebtCategory] = useState<FpiDebtCategory>("GOVERNMENT_SECURITIES_GSEC_OR_SDL");

  const grossInterestPayableInInr = parseFloat(interestInput) || 0;

  const result = calculateSection194ldFiiWithholding({
    isPayeeRegisteredFpiOrFii: isFpi,
    debtInstrumentCategory: debtCategory,
    grossInterestPayableInInr,
    payeeHasValidTaxResidencyCertificateOrPan: hasTrcOrPan,
  });

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.tag}>
          <Text style={styles.tagText}>FEATURE 361 • SEC 194LD</Text>
        </View>
        <Text style={styles.headerSubtitle}>FPI Concessional Rupee Debt TDS</Text>
      </View>

      <Text style={styles.title}>Sec 194LD Foreign Portfolio Investor 5% Concessional Bond TDS</Text>
      <Text style={styles.description}>
        Statutory withholding regime under Section 194LD and Section 115AD for Foreign Portfolio Investors (FPIs/FIIs)
        earning interest on Rupee-denominated corporate bonds, Government Securities (G-Sec/SDL), or Business Trust debt.
      </Text>

      {/* Debt Type Selector */}
      <Text style={styles.sectionLabel}>DEBT INSTRUMENT CATEGORY</Text>
      <View style={styles.categoryRow}>
        <TouchableOpacity
          style={[styles.catBtn, debtCategory === "GOVERNMENT_SECURITIES_GSEC_OR_SDL" && styles.catBtnActive]}
          onPress={() => setDebtCategory("GOVERNMENT_SECURITIES_GSEC_OR_SDL")}
        >
          <Text style={[styles.catBtnText, debtCategory === "GOVERNMENT_SECURITIES_GSEC_OR_SDL" && styles.catBtnTextActive]}>
            G-Secs / SDLs
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.catBtn, debtCategory === "RUPEE_DENOMINATED_CORPORATE_BONDS" && styles.catBtnActive]}
          onPress={() => setDebtCategory("RUPEE_DENOMINATED_CORPORATE_BONDS")}
        >
          <Text style={[styles.catBtnText, debtCategory === "RUPEE_DENOMINATED_CORPORATE_BONDS" && styles.catBtnTextActive]}>
            Corporate Bonds
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.catBtn, debtCategory === "MUNICIPAL_BONDS_OR_BUSINESS_TRUST_DEBT" && styles.catBtnActive]}
          onPress={() => setDebtCategory("MUNICIPAL_BONDS_OR_BUSINESS_TRUST_DEBT")}
        >
          <Text style={[styles.catBtnText, debtCategory === "MUNICIPAL_BONDS_OR_BUSINESS_TRUST_DEBT" && styles.catBtnTextActive]}>
            REIT / InvIT Debt
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.inputContainer}>
        <Text style={styles.label}>Gross Coupon / Interest Payable (₹)</Text>
        <TextInput
          style={styles.input}
          value={interestInput}
          onChangeText={setInterestInput}
          keyboardType="numeric"
          placeholder="5000000"
          placeholderTextColor="#64748B"
        />
      </View>

      <View style={styles.switchRow}>
        <View style={styles.switchLabelContainer}>
          <Text style={styles.switchTitle}>SEBI Registered FPI / FII</Text>
          <Text style={styles.switchSubtitle}>Payee is verified Foreign Institutional Investor</Text>
        </View>
        <Switch
          value={isFpi}
          onValueChange={setIsFpi}
          thumbColor={isFpi ? "#38BDF8" : "#64748B"}
          trackColor={{ false: "#334155", true: "#0284C7" }}
        />
      </View>

      <View style={styles.switchRow}>
        <View style={styles.switchLabelContainer}>
          <Text style={styles.switchTitle}>Valid TRC &amp; PAN on File</Text>
          <Text style={styles.switchSubtitle}>Avoids Section 206AA punitive 20% rate</Text>
        </View>
        <Switch
          value={hasTrcOrPan}
          onValueChange={setHasTrcOrPan}
          thumbColor={hasTrcOrPan ? "#38BDF8" : "#64748B"}
          trackColor={{ false: "#334155", true: "#0284C7" }}
        />
      </View>

      {/* Metrics Result */}
      <View style={styles.metricsBox}>
        <View style={styles.metricRow}>
          <Text style={styles.metricLabel}>Effective Concessional TDS Rate</Text>
          <Text style={[styles.metricValue, { color: result.isEligibleForSection194ld ? "#34D399" : "#F87171" }]}>
            {result.effectiveTdsRatePercent.toFixed(2)}%
          </Text>
        </View>
        <View style={styles.metricRow}>
          <Text style={styles.metricLabel}>Total TDS Deductible</Text>
          <Text style={[styles.metricValue, { color: "#F87171" }]}>
            ₹{Math.round(result.totalTdsDeductible).toLocaleString("en-IN")}
          </Text>
        </View>
        <View style={styles.metricRow}>
          <Text style={styles.metricLabel}>Net Disbursed to FPI Account</Text>
          <Text style={[styles.metricValue, { color: "#38BDF8" }]}>
            ₹{Math.round(result.netInterestDisbursedToFpi).toLocaleString("en-IN")}
          </Text>
        </View>
        <View style={[styles.metricRow, { borderBottomWidth: 0 }]}>
          <Text style={styles.metricLabel}>Tax Saved vs 20% Standard Rate</Text>
          <Text style={[styles.metricValue, { color: "#34D399" }]}>
            ₹{Math.round(result.taxSavedVersus20PercentDefaultRate).toLocaleString("en-IN")}
          </Text>
        </View>
      </View>

      {result.disqualificationReason && (
        <View style={styles.errorAlert}>
          <Text style={styles.errorText}>⚠ {result.disqualificationReason}</Text>
        </View>
      )}

      {result.notes.map((note: string, idx: number) => (
        <View key={idx} style={styles.noteItem}>
          <Text style={styles.noteBullet}>•</Text>
          <Text style={styles.noteText}>{note}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#1E293B",
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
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
    backgroundColor: "#1E3A8A",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  tagText: {
    color: "#60A5FA",
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  headerSubtitle: {
    color: "#94A3B8",
    fontSize: 12,
    fontWeight: "500",
  },
  title: {
    color: "#F8FAFC",
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 6,
  },
  description: {
    color: "#94A3B8",
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 16,
  },
  sectionLabel: {
    color: "#64748B",
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  categoryRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 14,
  },
  catBtn: {
    flex: 1,
    backgroundColor: "#0F172A",
    borderWidth: 1,
    borderColor: "#334155",
    borderRadius: 8,
    paddingVertical: 8,
    alignItems: "center",
  },
  catBtnActive: {
    backgroundColor: "#1E3A8A",
    borderColor: "#3B82F6",
  },
  catBtnText: {
    color: "#94A3B8",
    fontSize: 11,
    fontWeight: "600",
  },
  catBtnTextActive: {
    color: "#F8FAFC",
    fontWeight: "700",
  },
  inputContainer: {
    marginBottom: 12,
  },
  label: {
    color: "#CBD5E1",
    fontSize: 12,
    fontWeight: "600",
    marginBottom: 6,
  },
  input: {
    backgroundColor: "#0F172A",
    borderWidth: 1,
    borderColor: "#334155",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: "#F8FAFC",
    fontSize: 14,
  },
  switchRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#33415520",
  },
  switchLabelContainer: {
    flex: 1,
    paddingRight: 10,
  },
  switchTitle: {
    color: "#F8FAFC",
    fontSize: 13,
    fontWeight: "600",
  },
  switchSubtitle: {
    color: "#64748B",
    fontSize: 11,
    marginTop: 2,
  },
  metricsBox: {
    backgroundColor: "#0F172A",
    borderRadius: 12,
    padding: 14,
    marginVertical: 14,
    borderWidth: 1,
    borderColor: "#334155",
  },
  metricRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#1E293B",
  },
  metricLabel: {
    color: "#94A3B8",
    fontSize: 13,
  },
  metricValue: {
    fontSize: 14,
    fontWeight: "700",
  },
  errorAlert: {
    backgroundColor: "#7F1D1D20",
    borderWidth: 1,
    borderColor: "#EF4444",
    borderRadius: 8,
    padding: 10,
    marginBottom: 10,
  },
  errorText: {
    color: "#FCA5A5",
    fontSize: 12,
  },
  noteItem: {
    flexDirection: "row",
    marginTop: 6,
    alignItems: "flex-start",
  },
  noteBullet: {
    color: "#38BDF8",
    fontSize: 14,
    marginRight: 6,
    lineHeight: 18,
  },
  noteText: {
    color: "#94A3B8",
    fontSize: 12,
    lineHeight: 18,
    flex: 1,
  },
});
