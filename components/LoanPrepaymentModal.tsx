import React, { useMemo, useState } from "react";
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import * as Haptics from "expo-haptics";
import { Ionicons } from "@expo/vector-icons";
import { calculateLoanPrepayment } from "../lib/loanPrepayment";

interface LoanPrepaymentModalProps {
  visible: boolean;
  onClose: () => void;
  initialPrincipal?: number;
}

export const LoanPrepaymentModal: React.FC<LoanPrepaymentModalProps> = ({
  visible,
  onClose,
  initialPrincipal = 4000000,
}) => {
  const [principal, setPrincipal] = useState<number>(initialPrincipal > 0 ? initialPrincipal : 4000000);
  const [interestRate, setInterestRate] = useState<number>(8.5);
  const [tenureYears, setTenureYears] = useState<number>(20);
  const [monthlyPrepayment, setMonthlyPrepayment] = useState<number>(5000);
  const [extraEmiYearly, setExtraEmiYearly] = useState<boolean>(true);

  const summary = useMemo(
    () =>
      calculateLoanPrepayment({
        principal,
        annualInterestRatePct: interestRate,
        tenureYears,
        monthlyPrepayment,
        annualExtraEmiCount: extraEmiYearly ? 1 : 0,
      }),
    [principal, interestRate, tenureYears, monthlyPrepayment, extraEmiYearly]
  );

  const triggerHaptic = () => {
    try {
      if (Platform.OS !== "web") {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
    } catch {}
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <View style={styles.iconBox}>
                <Ionicons name="calculator" size={20} color="#38BDF8" />
              </View>
              <View>
                <Text style={styles.title}>LOAN PREPAYMENT ACCELERATOR</Text>
                <Text style={styles.subtitle}>Amortization & Interest Destroyer</Text>
              </View>
            </View>

            <Pressable
              onPress={() => {
                triggerHaptic();
                onClose();
              }}
              style={styles.closeBtn}
            >
              <Ionicons name="close" size={20} color="#94A3B8" />
            </Pressable>
          </View>

          <ScrollView style={styles.scrollArea} showsVerticalScrollIndicator={false}>
            {/* Hero Interest Saved Banner */}
            <View style={styles.heroBanner}>
              <View style={styles.heroTop}>
                <Text style={styles.heroLabel}>TOTAL INTEREST CRUSHED & SAVED</Text>
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>-{summary.interestSavedPct}% Saved</Text>
                </View>
              </View>

              <Text style={styles.heroAmount}>
                ₹{summary.totalInterestSaved.toLocaleString("en-IN")}
              </Text>

              <Text style={styles.heroDesc}>
                Shaves off {summary.tenureSavedYears} years ({summary.tenureSavedMonths} months)! Standard EMI: ₹{summary.standardEmi.toLocaleString("en-IN")}/mo.
              </Text>
            </View>

            {/* Prepayment Strategy Controls */}
            <Text style={styles.sectionTitle}>ACCELERATION HACKS</Text>
            <View style={styles.hacksCard}>
              <View style={styles.hackRow}>
                <View style={styles.hackLeft}>
                  <Ionicons name="flash" size={16} color="#38BDF8" />
                  <Text style={styles.hackLabel}>Extra Monthly Principal Prepayment</Text>
                </View>
                <View style={styles.inputBox}>
                  <Text style={styles.currencyPrefix}>₹</Text>
                  <TextInput
                    style={styles.textInputMini}
                    keyboardType="numeric"
                    value={String(monthlyPrepayment)}
                    onChangeText={(v) => setMonthlyPrepayment(Number(v.replace(/[^0-9]/g, "")) || 0)}
                  />
                </View>
              </View>

              <Pressable
                style={styles.hackRow}
                onPress={() => {
                  triggerHaptic();
                  setExtraEmiYearly(!extraEmiYearly);
                }}
              >
                <View style={styles.hackLeft}>
                  <Ionicons name="calendar" size={16} color="#10B981" />
                  <View>
                    <Text style={styles.hackLabel}>The 13th EMI Rule</Text>
                    <Text style={styles.hackSub}>Pay 1 extra standard EMI once every year</Text>
                  </View>
                </View>
                <Ionicons
                  name={extraEmiYearly ? "checkbox" : "square-outline"}
                  size={22}
                  color={extraEmiYearly ? "#10B981" : "#64748B"}
                />
              </Pressable>
            </View>

            {/* Comparative Metrics Table */}
            <Text style={styles.sectionTitle}>BEFORE VS AFTER PREPAYMENT</Text>
            <View style={styles.comparisonTable}>
              <View style={styles.tableRow}>
                <Text style={styles.tableColLabel}>Metric</Text>
                <Text style={styles.tableColHeader}>Standard Loan</Text>
                <Text style={[styles.tableColHeader, { color: "#38BDF8" }]}>With Hacks</Text>
              </View>

              <View style={styles.tableRow}>
                <Text style={styles.tableCellLabel}>Loan Duration</Text>
                <Text style={styles.tableCellVal}>{tenureYears} Years</Text>
                <Text style={[styles.tableCellVal, { color: "#10B981", fontWeight: "800" }]}>
                  {(summary.newTenureMonths / 12).toFixed(1)} Years
                </Text>
              </View>

              <View style={styles.tableRow}>
                <Text style={styles.tableCellLabel}>Total Interest</Text>
                <Text style={[styles.tableCellVal, { color: "#EF4444" }]}>
                  ₹{(summary.totalStandardInterest / 100000).toFixed(1)} L
                </Text>
                <Text style={[styles.tableCellVal, { color: "#10B981", fontWeight: "800" }]}>
                  ₹{(summary.acceleratedTotalInterest / 100000).toFixed(1)} L
                </Text>
              </View>

              <View style={styles.tableRow}>
                <Text style={styles.tableCellLabel}>Total Outflow</Text>
                <Text style={styles.tableCellVal}>
                  ₹{(summary.totalStandardPayment / 100000).toFixed(1)} L
                </Text>
                <Text style={[styles.tableCellVal, { color: "#38BDF8", fontWeight: "800" }]}>
                  ₹{(summary.acceleratedTotalPayment / 100000).toFixed(1)} L
                </Text>
              </View>
            </View>

            {/* Interactive Loan Parameters */}
            <Text style={styles.sectionTitle}>LOAN PARAMETERS</Text>
            <View style={styles.paramsGrid}>
              <View style={styles.paramCol}>
                <Text style={styles.paramLabel}>Principal (₹)</Text>
                <TextInput
                  style={styles.paramInput}
                  keyboardType="numeric"
                  value={String(principal)}
                  onChangeText={(v) => setPrincipal(Number(v.replace(/[^0-9]/g, "")) || 0)}
                />
              </View>

              <View style={styles.paramCol}>
                <Text style={styles.paramLabel}>Interest Rate (% p.a.)</Text>
                <TextInput
                  style={styles.paramInput}
                  keyboardType="numeric"
                  value={String(interestRate)}
                  onChangeText={(v) => setInterestRate(Number(v.replace(/[^0-9.]/g, "")) || 8.5)}
                />
              </View>

              <View style={styles.paramCol}>
                <Text style={styles.paramLabel}>Tenure (Years)</Text>
                <TextInput
                  style={styles.paramInput}
                  keyboardType="numeric"
                  value={String(tenureYears)}
                  onChangeText={(v) => setTenureYears(Number(v.replace(/[^0-9]/g, "")) || 20)}
                />
              </View>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.75)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: "#0B1120",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 18,
    paddingHorizontal: 18,
    paddingBottom: 28,
    maxHeight: "88%",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: "rgba(56, 189, 248, 0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 14,
    fontWeight: "800",
    color: "#F8FAFC",
    letterSpacing: 0.5,
  },
  subtitle: {
    fontSize: 11,
    color: "#94A3B8",
  },
  closeBtn: {
    padding: 6,
    borderRadius: 8,
    backgroundColor: "rgba(255, 255, 255, 0.05)",
  },
  scrollArea: {
    marginBottom: 10,
  },
  heroBanner: {
    backgroundColor: "rgba(56, 189, 248, 0.08)",
    borderWidth: 1,
    borderColor: "rgba(56, 189, 248, 0.3)",
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  heroTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  heroLabel: {
    fontSize: 10,
    color: "#38BDF8",
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  badge: {
    backgroundColor: "rgba(56, 189, 248, 0.15)",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  badgeText: {
    color: "#38BDF8",
    fontSize: 10,
    fontWeight: "700",
  },
  heroAmount: {
    fontSize: 28,
    fontWeight: "900",
    color: "#FFFFFF",
    marginBottom: 4,
  },
  heroDesc: {
    fontSize: 11,
    color: "#94A3B8",
    lineHeight: 16,
  },
  sectionTitle: {
    fontSize: 10,
    fontWeight: "800",
    color: "#64748B",
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  hacksCard: {
    backgroundColor: "rgba(255, 255, 255, 0.03)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    borderRadius: 14,
    padding: 14,
    gap: 12,
    marginBottom: 16,
  },
  hackRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  hackLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
  },
  hackLabel: {
    fontSize: 12,
    color: "#F8FAFC",
    fontWeight: "700",
  },
  hackSub: {
    fontSize: 10,
    color: "#64748B",
  },
  inputBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.12)",
    borderRadius: 8,
    paddingHorizontal: 8,
  },
  currencyPrefix: {
    fontSize: 11,
    color: "#94A3B8",
    marginRight: 4,
  },
  textInputMini: {
    color: "#F8FAFC",
    fontSize: 12,
    fontWeight: "700",
    minWidth: 60,
    paddingVertical: 4,
    textAlign: "right",
  },
  comparisonTable: {
    backgroundColor: "rgba(255, 255, 255, 0.03)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    borderRadius: 14,
    padding: 12,
    gap: 10,
    marginBottom: 16,
  },
  tableRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  tableColLabel: {
    flex: 1.2,
    fontSize: 10,
    color: "#64748B",
    fontWeight: "800",
  },
  tableColHeader: {
    flex: 1,
    fontSize: 10,
    color: "#94A3B8",
    fontWeight: "800",
    textAlign: "right",
  },
  tableCellLabel: {
    flex: 1.2,
    fontSize: 11,
    color: "#94A3B8",
    fontWeight: "600",
  },
  tableCellVal: {
    flex: 1,
    fontSize: 12,
    color: "#F8FAFC",
    fontWeight: "700",
    textAlign: "right",
  },
  paramsGrid: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 10,
  },
  paramCol: {
    flex: 1,
  },
  paramLabel: {
    fontSize: 9,
    color: "#94A3B8",
    marginBottom: 4,
    fontWeight: "600",
  },
  paramInput: {
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)",
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 6,
    color: "#F8FAFC",
    fontSize: 12,
    fontWeight: "700",
  },
});

