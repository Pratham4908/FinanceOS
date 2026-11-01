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
import { calculateNpsProjections } from "../lib/npsSimulator";

interface NpsSimulatorModalProps {
  visible: boolean;
  onClose: () => void;
}

export const NpsSimulatorModal: React.FC<NpsSimulatorModalProps> = ({
  visible,
  onClose,
}) => {
  const [currentAge, setCurrentAge] = useState<number>(26);
  const [monthlyContribution, setMonthlyContribution] = useState<number>(5000);
  const [expectedReturn, setExpectedReturn] = useState<number>(10);
  const [annuityPct, setAnnuityPct] = useState<number>(40);

  const report = useMemo(
    () =>
      calculateNpsProjections({
        currentAge,
        monthlyContribution,
        expectedAnnualReturnPct: expectedReturn,
        annuityPercentAtSixty: annuityPct,
        expectedAnnuityRatePct: 6.5,
      }),
    [currentAge, monthlyContribution, expectedReturn, annuityPct]
  );

  const triggerHaptic = () => {
    try {
      if (Platform.OS !== "web") {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
    } catch {}
  };

  const formatCr = (val: number) => {
    if (val >= 10000000) return `₹${(val / 10000000).toFixed(2)} Cr`;
    return `₹${(val / 100000).toFixed(1)} L`;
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
                <Ionicons name="umbrella" size={20} color="#A855F7" />
              </View>
              <View>
                <Text style={styles.title}>NATIONAL PENSION SYSTEM (NPS)</Text>
                <Text style={styles.subtitle}>Tier-1 Retirement Annuity & 80CCD(1B)</Text>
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
            {/* Hero Monthly Pension Banner */}
            <View style={styles.heroBanner}>
              <View style={styles.heroTop}>
                <Text style={styles.heroLabel}>LIFELONG MONTHLY PENSION</Text>
                <View style={styles.taxBadge}>
                  <Text style={styles.taxBadgeText}>60% Tax-Free</Text>
                </View>
              </View>

              <Text style={styles.heroAmount}>
                ₹{report.monthlyPensionForLife.toLocaleString("en-IN")}/mo
              </Text>

              <Text style={styles.heroDesc}>
                Plus {formatCr(report.taxFreeLumpSumAtSixty)} 100% tax-free lump sum at age 60! Total corpus: {formatCr(report.totalMaturityCorpus)}.
              </Text>
            </View>

            {/* 80CCD(1B) Tax Saving Highlight */}
            <View style={styles.taxShieldCard}>
              <View style={styles.shieldLeft}>
                <Ionicons name="shield-checkmark" size={18} color="#10B981" />
                <View>
                  <Text style={styles.shieldTitle}>Section 80CCD(1B) Tax Shield</Text>
                  <Text style={styles.shieldSub}>Exclusive ₹50,000 deduction above 80C</Text>
                </View>
              </View>
              <Text style={styles.shieldSaved}>+₹{report.annualTaxSaved80Ccd.toLocaleString("en-IN")}/yr</Text>
            </View>

            {/* Split Visualization */}
            <Text style={styles.sectionTitle}>CORPUS SPLIT AT AGE 60</Text>
            <View style={styles.splitGrid}>
              <View style={styles.splitCard}>
                <Text style={styles.splitLabel}>Lump-Sum (100% Tax-Free)</Text>
                <Text style={styles.splitVal}>{formatCr(report.taxFreeLumpSumAtSixty)}</Text>
                <Text style={styles.splitPct}>{100 - annuityPct}% of Corpus</Text>
              </View>

              <View style={[styles.splitCard, { borderColor: "rgba(168, 85, 247, 0.3)" }]}>
                <Text style={[styles.splitLabel, { color: "#C084FC" }]}>Annuity (For Pension)</Text>
                <Text style={[styles.splitVal, { color: "#C084FC" }]}>
                  {formatCr(report.annuityCorpus)}
                </Text>
                <Text style={styles.splitPct}>{annuityPct}% of Corpus</Text>
              </View>
            </View>

            {/* Interactive Inputs */}
            <Text style={styles.sectionTitle}>CONTRIBUTION PARAMETERS</Text>
            <View style={styles.inputRow}>
              <View style={styles.inputCol}>
                <Text style={styles.inputLabel}>Current Age</Text>
                <TextInput
                  style={styles.textInput}
                  keyboardType="numeric"
                  value={String(currentAge)}
                  onChangeText={(v) => setCurrentAge(Number(v.replace(/[^0-9]/g, "")) || 20)}
                />
              </View>

              <View style={styles.inputCol}>
                <Text style={styles.inputLabel}>Monthly SIP (₹)</Text>
                <TextInput
                  style={styles.textInput}
                  keyboardType="numeric"
                  value={String(monthlyContribution)}
                  onChangeText={(v) => setMonthlyContribution(Number(v.replace(/[^0-9]/g, "")) || 500)}
                />
              </View>

              <View style={styles.inputCol}>
                <Text style={styles.inputLabel}>Return (% p.a.)</Text>
                <TextInput
                  style={styles.textInput}
                  keyboardType="numeric"
                  value={String(expectedReturn)}
                  onChangeText={(v) => setExpectedReturn(Number(v.replace(/[^0-9.]/g, "")) || 10)}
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
    backgroundColor: "rgba(168, 85, 247, 0.15)",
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
    backgroundColor: "rgba(168, 85, 247, 0.08)",
    borderWidth: 1,
    borderColor: "rgba(168, 85, 247, 0.3)",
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
    color: "#C084FC",
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  taxBadge: {
    backgroundColor: "rgba(16, 185, 129, 0.15)",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  taxBadgeText: {
    color: "#10B981",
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
  taxShieldCard: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "rgba(16, 185, 129, 0.08)",
    borderWidth: 1,
    borderColor: "rgba(16, 185, 129, 0.2)",
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  shieldLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  shieldTitle: {
    fontSize: 12,
    fontWeight: "700",
    color: "#F8FAFC",
  },
  shieldSub: {
    fontSize: 10,
    color: "#94A3B8",
  },
  shieldSaved: {
    fontSize: 14,
    fontWeight: "800",
    color: "#10B981",
  },
  sectionTitle: {
    fontSize: 10,
    fontWeight: "800",
    color: "#64748B",
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  splitGrid: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 16,
  },
  splitCard: {
    flex: 1,
    backgroundColor: "rgba(255, 255, 255, 0.03)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    borderRadius: 12,
    padding: 12,
    alignItems: "center",
  },
  splitLabel: {
    fontSize: 10,
    color: "#94A3B8",
    marginBottom: 4,
    fontWeight: "600",
  },
  splitVal: {
    fontSize: 15,
    fontWeight: "800",
    color: "#F8FAFC",
    marginBottom: 2,
  },
  splitPct: {
    fontSize: 10,
    color: "#64748B",
    fontWeight: "600",
  },
  inputRow: {
    flexDirection: "row",
    gap: 8,
  },
  inputCol: {
    flex: 1,
  },
  inputLabel: {
    fontSize: 9,
    color: "#94A3B8",
    marginBottom: 4,
    fontWeight: "600",
  },
  textInput: {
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

