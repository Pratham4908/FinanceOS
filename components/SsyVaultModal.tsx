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
  calculateSsyProjection,
  CURRENT_SSY_RATE_PCT,
  MAX_SSY_ANNUAL_DEPOSIT,
} from "../lib/ssyCalculator";

interface SsyVaultModalProps {
  visible: boolean;
  onClose: () => void;
}

export const SsyVaultModal: React.FC<SsyVaultModalProps> = ({
  visible,
  onClose,
}) => {
  const [childAge, setChildAge] = useState<number>(1);
  const [annualDeposit, setAnnualDeposit] = useState<number>(MAX_SSY_ANNUAL_DEPOSIT);

  const report = useMemo(
    () =>
      calculateSsyProjection({
        girlChildAge: childAge,
        annualDeposit,
        annualInterestRatePct: CURRENT_SSY_RATE_PCT,
      }),
    [childAge, annualDeposit]
  );

  const triggerHaptic = () => {
    try {
      if (Platform.OS !== "web") {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
    } catch {}
  };

  const formatLakhsCr = (val: number) => {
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
                <Ionicons name="sparkles" size={20} color="#EC4899" />
              </View>
              <View>
                <Text style={styles.title}>SUKANYA SAMRIDDHI YOJANA (SSY)</Text>
                <Text style={styles.subtitle}>Sovereign {CURRENT_SSY_RATE_PCT}% EEE Compounding Vault</Text>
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
            {/* Hero Maturity Banner */}
            <View style={styles.heroBanner}>
              <View style={styles.heroTop}>
                <Text style={styles.heroLabel}>TAX-FREE CORPUS AT MATURITY ({report.maturityYear})</Text>
                <View style={styles.eeeBadge}>
                  <Text style={styles.eeeBadgeText}>EEE 100% Tax-Free</Text>
                </View>
              </View>

              <Text style={styles.heroAmount}>{formatLakhsCr(report.maturityCorpus)}</Text>

              <Text style={styles.heroDesc}>
                Total invested: {formatLakhsCr(report.totalPrincipalInvested)} over 15 years. Pure tax-free interest earned: {formatLakhsCr(report.totalTaxFreeInterestEarned)} ({report.interestMultiplierRatio}x gain)!
              </Text>
            </View>

            {/* Age 18 Education Milestone Banner */}
            <View style={styles.milestoneCard}>
              <View style={styles.milestoneLeft}>
                <Ionicons name="school" size={18} color="#10B981" />
                <View>
                  <Text style={styles.milestoneTitle}>Higher Education Partial Withdrawal</Text>
                  <Text style={styles.milestoneSub}>Up to 50% balance unlocked at age 18</Text>
                </View>
              </View>
              <Text style={styles.milestoneAmount}>
                {formatLakhsCr(report.educationWithdrawalAvailableAt18)}
              </Text>
            </View>

            {/* Quick Annual Deposit Presets */}
            <Text style={styles.sectionTitle}>SELECT ANNUAL DEPOSIT</Text>
            <View style={styles.presetsRow}>
              {[25000, 50000, 100000, 150000].map((amt) => (
                <Pressable
                  key={amt}
                  onPress={() => {
                    triggerHaptic();
                    setAnnualDeposit(amt);
                  }}
                  style={[
                    styles.presetChip,
                    annualDeposit === amt && styles.presetChipActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.presetText,
                      annualDeposit === amt && styles.presetTextActive,
                    ]}
                  >
                    {amt >= 100000 ? `₹${amt / 100000}L` : `₹${amt / 1000}k`}
                  </Text>
                </Pressable>
              ))}
            </View>

            {/* Interactive Inputs */}
            <Text style={styles.sectionTitle}>ACCOUNT DETAILS</Text>
            <View style={styles.inputRow}>
              <View style={styles.inputCol}>
                <Text style={styles.inputLabel}>Girl Child Age (0-10)</Text>
                <TextInput
                  style={styles.textInput}
                  keyboardType="numeric"
                  value={String(childAge)}
                  onChangeText={(v) => setChildAge(Number(v.replace(/[^0-9]/g, "")) || 0)}
                />
              </View>

              <View style={styles.inputCol}>
                <Text style={styles.inputLabel}>Annual Deposit (Max ₹1.5L)</Text>
                <TextInput
                  style={styles.textInput}
                  keyboardType="numeric"
                  value={String(annualDeposit)}
                  onChangeText={(v) => setAnnualDeposit(Number(v.replace(/[^0-9]/g, "")) || 250)}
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
    backgroundColor: "rgba(236, 72, 153, 0.15)",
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
    backgroundColor: "rgba(236, 72, 153, 0.08)",
    borderWidth: 1,
    borderColor: "rgba(236, 72, 153, 0.3)",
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
    color: "#EC4899",
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  eeeBadge: {
    backgroundColor: "rgba(16, 185, 129, 0.15)",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  eeeBadgeText: {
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
  milestoneCard: {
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
  milestoneLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  milestoneTitle: {
    fontSize: 12,
    fontWeight: "700",
    color: "#F8FAFC",
  },
  milestoneSub: {
    fontSize: 10,
    color: "#94A3B8",
  },
  milestoneAmount: {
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
    backgroundColor: "rgba(236, 72, 153, 0.2)",
    borderColor: "#EC4899",
  },
  presetText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#94A3B8",
  },
  presetTextActive: {
    color: "#EC4899",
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

