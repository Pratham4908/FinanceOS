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
import {
  calculateSalaryBreakdown,
  calculateHikeBenefit,
} from "../lib/salaryBreakdown";

interface SalaryBreakdownModalProps {
  visible: boolean;
  onClose: () => void;
  initialCtc?: number;
}

export const SalaryBreakdownModal: React.FC<SalaryBreakdownModalProps> = ({
  visible,
  onClose,
  initialCtc = 1500000,
}) => {
  const [ctc, setCtc] = useState<number>(initialCtc > 0 ? initialCtc : 1500000);
  const [hikeInput, setHikeInput] = useState<number>(300000);

  const breakdown = useMemo(() => calculateSalaryBreakdown(ctc), [ctc]);
  const hikeBenefit = useMemo(
    () => calculateHikeBenefit(ctc, hikeInput),
    [ctc, hikeInput]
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
                <Ionicons name="cash" size={20} color="#14B8A6" />
              </View>
              <View>
                <Text style={styles.title}>CTC VS IN-HAND DECONSTRUCTOR</Text>
                <Text style={styles.subtitle}>Form 16 & Salary Slip Intelligence</Text>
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
            {/* Hero In-Hand Salary Banner */}
            <View style={styles.heroBanner}>
              <View style={styles.heroTop}>
                <Text style={styles.heroLabel}>NET MONTHLY TAKE-HOME CASH</Text>
                <View style={styles.taxBadge}>
                  <Text style={styles.taxBadgeText}>
                    {breakdown.effectiveTaxRatePct}% Eff. Tax
                  </Text>
                </View>
              </View>

              <Text style={styles.heroAmount}>
                ₹{breakdown.netInHandMonthly.toLocaleString("en-IN")}/mo
              </Text>

              <Text style={styles.heroDesc}>
                From ₹{(breakdown.annualCtc / 100000).toFixed(1)} LPA CTC (₹{breakdown.monthlyCtc.toLocaleString("en-IN")}/mo CTC). Total annual in-hand: ₹{breakdown.annualNetInHand.toLocaleString("en-IN")}.
              </Text>
            </View>

            {/* Quick CTC Presets */}
            <Text style={styles.sectionTitle}>SELECT CTC PRESET</Text>
            <View style={styles.presetsRow}>
              {[600000, 1200000, 1800000, 2500000, 4000000].map((preset) => (
                <Pressable
                  key={preset}
                  onPress={() => {
                    triggerHaptic();
                    setCtc(preset);
                  }}
                  style={[
                    styles.presetChip,
                    ctc === preset && styles.presetChipActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.presetText,
                      ctc === preset && styles.presetTextActive,
                    ]}
                  >
                    {preset / 100000}L
                  </Text>
                </Pressable>
              ))}
            </View>

            {/* Monthly Salary Slip Mockup */}
            <Text style={styles.sectionTitle}>MONTHLY PAYSLIP DECONSTRUCTION</Text>
            <View style={styles.slipCard}>
              {/* Earnings Section */}
              <View style={styles.slipSection}>
                <Text style={styles.slipHeading}>GROSS EARNINGS (+₹{breakdown.grossMonthly.toLocaleString("en-IN")})</Text>
                <View style={styles.slipRow}>
                  <Text style={styles.slipLabel}>Basic Salary (40%)</Text>
                  <Text style={styles.slipVal}>₹{breakdown.basicMonthly.toLocaleString("en-IN")}</Text>
                </View>
                <View style={styles.slipRow}>
                  <Text style={styles.slipLabel}>House Rent Allowance (HRA)</Text>
                  <Text style={styles.slipVal}>₹{breakdown.hraMonthly.toLocaleString("en-IN")}</Text>
                </View>
                <View style={styles.slipRow}>
                  <Text style={styles.slipLabel}>Special Allowance</Text>
                  <Text style={styles.slipVal}>₹{breakdown.specialAllowanceMonthly.toLocaleString("en-IN")}</Text>
                </View>
              </View>

              {/* Deductions Section */}
              <View style={styles.slipSectionDeductions}>
                <Text style={[styles.slipHeading, { color: "#EF4444" }]}>
                  MONTHLY DEDUCTIONS (-₹{breakdown.totalDeductionsMonthly.toLocaleString("en-IN")})
                </Text>
                <View style={styles.slipRow}>
                  <Text style={styles.slipLabel}>Employee EPF (12%)</Text>
                  <Text style={[styles.slipVal, { color: "#EF4444" }]}>
                    -₹{breakdown.employeePfMonthly.toLocaleString("en-IN")}
                  </Text>
                </View>
                <View style={styles.slipRow}>
                  <Text style={styles.slipLabel}>Professional Tax (PT)</Text>
                  <Text style={[styles.slipVal, { color: "#EF4444" }]}>
                    -₹{breakdown.professionalTaxMonthly}
                  </Text>
                </View>
                <View style={styles.slipRow}>
                  <Text style={styles.slipLabel}>TDS Income Tax (New Regime)</Text>
                  <Text style={[styles.slipVal, { color: "#EF4444" }]}>
                    -₹{breakdown.monthlyTdsTax.toLocaleString("en-IN")}
                  </Text>
                </View>
              </View>

              {/* Employer Contributions Section */}
              <View style={styles.slipSectionEmployer}>
                <Text style={[styles.slipHeading, { color: "#94A3B8" }]}>
                  PART OF CTC (PAID BY EMPLOYER)
                </Text>
                <View style={styles.slipRow}>
                  <Text style={styles.slipLabelMuted}>Employer PF Contribution</Text>
                  <Text style={styles.slipValMuted}>₹{breakdown.employerPfMonthly.toLocaleString("en-IN")}</Text>
                </View>
                <View style={styles.slipRow}>
                  <Text style={styles.slipLabelMuted}>Gratuity Allocation (4.81%)</Text>
                  <Text style={styles.slipValMuted}>₹{breakdown.gratuityMonthly.toLocaleString("en-IN")}</Text>
                </View>
              </View>
            </View>

            {/* Raise / Increment Benefit Simulator */}
            <Text style={styles.sectionTitle}>APPRAISAL / HIKE SIMULATOR</Text>
            <View style={styles.hikeCard}>
              <View style={styles.hikeInputRow}>
                <Text style={styles.hikeInputLabel}>Hypothetical Annual Raise</Text>
                <TextInput
                  style={styles.hikeInput}
                  keyboardType="numeric"
                  value={String(hikeInput)}
                  onChangeText={(v) => setHikeInput(Number(v.replace(/[^0-9]/g, "")) || 0)}
                />
              </View>

              <View style={styles.hikeResultBox}>
                <View>
                  <Text style={styles.hikeResultLabel}>Extra In-Hand Cash</Text>
                  <Text style={styles.hikeResultAmount}>
                    +₹{hikeBenefit.monthlyInHandGain.toLocaleString("en-IN")}/mo
                  </Text>
                </View>
                <View style={styles.realizationBadge}>
                  <Text style={styles.realizationText}>
                    {hikeBenefit.inHandRealizationPct}% Realized
                  </Text>
                </View>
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
    backgroundColor: "rgba(20, 184, 166, 0.15)",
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
    backgroundColor: "rgba(20, 184, 166, 0.08)",
    borderWidth: 1,
    borderColor: "rgba(20, 184, 166, 0.3)",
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
    color: "#14B8A6",
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  taxBadge: {
    backgroundColor: "rgba(20, 184, 166, 0.15)",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  taxBadgeText: {
    color: "#14B8A6",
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
  },
  sectionTitle: {
    fontSize: 10,
    fontWeight: "800",
    color: "#64748B",
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  presetsRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 16,
  },
  presetChip: {
    flex: 1,
    backgroundColor: "rgba(255, 255, 255, 0.03)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    borderRadius: 10,
    paddingVertical: 8,
    alignItems: "center",
  },
  presetChipActive: {
    backgroundColor: "rgba(20, 184, 166, 0.2)",
    borderColor: "#14B8A6",
  },
  presetText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#94A3B8",
  },
  presetTextActive: {
    color: "#14B8A6",
  },
  slipCard: {
    backgroundColor: "rgba(255, 255, 255, 0.03)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    borderRadius: 14,
    padding: 14,
    gap: 14,
    marginBottom: 16,
  },
  slipSection: {
    gap: 6,
  },
  slipSectionDeductions: {
    gap: 6,
    borderTopWidth: 1,
    borderTopColor: "rgba(255, 255, 255, 0.06)",
    paddingTop: 12,
  },
  slipSectionEmployer: {
    gap: 6,
    borderTopWidth: 1,
    borderTopColor: "rgba(255, 255, 255, 0.06)",
    paddingTop: 12,
  },
  slipHeading: {
    fontSize: 10,
    fontWeight: "800",
    color: "#10B981",
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  slipRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  slipLabel: {
    fontSize: 12,
    color: "#CBD5E1",
  },
  slipVal: {
    fontSize: 12,
    fontWeight: "700",
    color: "#F8FAFC",
  },
  slipLabelMuted: {
    fontSize: 11,
    color: "#64748B",
  },
  slipValMuted: {
    fontSize: 11,
    color: "#64748B",
  },
  hikeCard: {
    backgroundColor: "rgba(255, 255, 255, 0.03)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    borderRadius: 14,
    padding: 14,
    gap: 12,
    marginBottom: 10,
  },
  hikeInputRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  hikeInputLabel: {
    fontSize: 12,
    color: "#94A3B8",
    fontWeight: "600",
  },
  hikeInput: {
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.12)",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 6,
    color: "#F8FAFC",
    fontSize: 13,
    fontWeight: "700",
    minWidth: 110,
    textAlign: "right",
  },
  hikeResultBox: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "rgba(20, 184, 166, 0.08)",
    borderRadius: 10,
    padding: 10,
  },
  hikeResultLabel: {
    fontSize: 10,
    color: "#94A3B8",
  },
  hikeResultAmount: {
    fontSize: 16,
    fontWeight: "800",
    color: "#10B981",
  },
  realizationBadge: {
    backgroundColor: "rgba(16, 185, 129, 0.15)",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  realizationText: {
    color: "#10B981",
    fontSize: 11,
    fontWeight: "800",
  },
});

