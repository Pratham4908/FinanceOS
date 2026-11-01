import React, { useState, useMemo } from "react";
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
  calculateFireMetrics,
  formatFireCurrency,
  FireProfile,
} from "../lib/fireCalculator";

interface FireCalculatorModalProps {
  visible: boolean;
  onClose: () => void;
  initialNetWorth?: number;
  initialMonthlyExpense?: number;
}

export const FireCalculatorModal: React.FC<FireCalculatorModalProps> = ({
  visible,
  onClose,
  initialNetWorth = 500000,
  initialMonthlyExpense = 35000,
}) => {
  const [currentAge, setCurrentAge] = useState<number>(26);
  const [netWorth, setNetWorth] = useState<number>(initialNetWorth || 500000);
  const [monthlyExpense, setMonthlyExpense] = useState<number>(initialMonthlyExpense || 35000);
  const [monthlySIP, setMonthlySIP] = useState<number>(20000);
  const [expectedReturn, setExpectedReturn] = useState<number>(12);
  const [activeTier, setActiveTier] = useState<"lean" | "standard" | "fat" | "coast">("standard");

  const fireProfile: FireProfile = useMemo(
    () => ({
      currentAge,
      currentNetWorth: netWorth,
      monthlyExpense,
      monthlyInvestment: monthlySIP,
      expectedAnnualReturnPct: expectedReturn,
      expectedInflationPct: 6,
      safeWithdrawalRatePct: 4,
    }),
    [currentAge, netWorth, monthlyExpense, monthlySIP, expectedReturn]
  );

  const metrics = useMemo(() => calculateFireMetrics(fireProfile), [fireProfile]);

  const triggerHaptic = () => {
    try {
      if (Platform.OS !== "web") {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
    } catch {}
  };

  const getTargetForTier = () => {
    switch (activeTier) {
      case "lean":
        return metrics.leanFireTarget;
      case "fat":
        return metrics.fatFireTarget;
      case "coast":
        return metrics.coastFireTarget;
      default:
        return metrics.standardFireTarget;
    }
  };

  const tierTarget = getTargetForTier();
  const tierProgress = Math.min(100, Math.max(0, (netWorth / Math.max(1, tierTarget)) * 100));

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
              <View style={styles.fireIconBox}>
                <Ionicons name="flame" size={20} color="#F59E0B" />
              </View>
              <View>
                <Text style={styles.title}>FIRE VELOCITY ENGINE</Text>
                <Text style={styles.subtitle}>Retirement & Financial Independence</Text>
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
            {/* Primary Hero Countdown */}
            <View style={styles.heroCard}>
              <View style={styles.heroTop}>
                <Text style={styles.heroLabel}>PROJECTED FREEDOM DATE</Text>
                <View style={styles.realReturnBadge}>
                  <Text style={styles.realReturnText}>+{metrics.realReturnPct}% Real CAGR</Text>
                </View>
              </View>

              <View style={styles.heroTargetRow}>
                <Text style={styles.heroYear}>
                  {metrics.isFireAchieved ? "FIRE ACHIEVED! 🚀" : `${metrics.targetYear}`}
                </Text>
                {!metrics.isFireAchieved && (
                  <Text style={styles.heroAge}>Age {metrics.targetFireAge} ({metrics.yearsToFire} yrs)</Text>
                )}
              </View>

              {/* Progress Bar */}
              <View style={styles.progressContainer}>
                <View style={[styles.progressBar, { width: `${tierProgress}%` }]} />
              </View>
              <View style={styles.progressLabels}>
                <Text style={styles.progressCurrent}>
                  Current: {formatFireCurrency(netWorth)} ({tierProgress.toFixed(1)}%)
                </Text>
                <Text style={styles.progressGoal}>
                  Goal: {formatFireCurrency(tierTarget)}
                </Text>
              </View>
            </View>

            {/* FIRE Tiers Tabs */}
            <Text style={styles.sectionHeader}>SELECT FIRE ARCHETYPE</Text>
            <View style={styles.tierSelector}>
              {(["lean", "standard", "fat", "coast"] as const).map((tier) => (
                <Pressable
                  key={tier}
                  onPress={() => {
                    triggerHaptic();
                    setActiveTier(tier);
                  }}
                  style={[
                    styles.tierTab,
                    activeTier === tier && styles.tierTabActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.tierTabText,
                      activeTier === tier && styles.tierTabTextActive,
                    ]}
                  >
                    {tier.toUpperCase()}
                  </Text>
                  <Text style={styles.tierAmountText}>
                    {tier === "lean" && formatFireCurrency(metrics.leanFireTarget)}
                    {tier === "standard" && formatFireCurrency(metrics.standardFireTarget)}
                    {tier === "fat" && formatFireCurrency(metrics.fatFireTarget)}
                    {tier === "coast" && formatFireCurrency(metrics.coastFireTarget)}
                  </Text>
                </Pressable>
              ))}
            </View>

            {/* Interactive What-If Simulator Inputs */}
            <Text style={styles.sectionHeader}>PERSONAL PARAMETERS & WHAT-IF</Text>
            <View style={styles.inputGrid}>
              <View style={styles.inputCol}>
                <Text style={styles.inputLabel}>Current Age</Text>
                <View style={styles.inputBox}>
                  <TextInput
                    style={styles.textInput}
                    keyboardType="numeric"
                    value={String(currentAge)}
                    onChangeText={(v) => setCurrentAge(Number(v.replace(/[^0-9]/g, "")) || 18)}
                  />
                  <Text style={styles.unitText}>yrs</Text>
                </View>
              </View>

              <View style={styles.inputCol}>
                <Text style={styles.inputLabel}>Monthly Expense</Text>
                <View style={styles.inputBox}>
                  <TextInput
                    style={styles.textInput}
                    keyboardType="numeric"
                    value={String(monthlyExpense)}
                    onChangeText={(v) => setMonthlyExpense(Number(v.replace(/[^0-9]/g, "")) || 0)}
                  />
                  <Text style={styles.unitText}>₹/mo</Text>
                </View>
              </View>

              <View style={styles.inputCol}>
                <Text style={styles.inputLabel}>Monthly SIP Savings</Text>
                <View style={styles.inputBox}>
                  <TextInput
                    style={styles.textInput}
                    keyboardType="numeric"
                    value={String(monthlySIP)}
                    onChangeText={(v) => setMonthlySIP(Number(v.replace(/[^0-9]/g, "")) || 0)}
                  />
                  <Text style={styles.unitText}>₹/mo</Text>
                </View>
              </View>

              <View style={styles.inputCol}>
                <Text style={styles.inputLabel}>Expected Return</Text>
                <View style={styles.inputBox}>
                  <TextInput
                    style={styles.textInput}
                    keyboardType="numeric"
                    value={String(expectedReturn)}
                    onChangeText={(v) => setExpectedReturn(Number(v.replace(/[^0-9]/g, "")) || 10)}
                  />
                  <Text style={styles.unitText}>% p.a.</Text>
                </View>
              </View>
            </View>

            {/* Quick Acceleration Hacks */}
            <View style={styles.insightBox}>
              <Ionicons name="sparkles" size={16} color="#10B981" />
              <Text style={styles.insightText}>
                Increasing SIP by ₹5,000/mo moves your retirement {Math.max(1, Math.round(metrics.yearsToFire * 0.12))} years earlier!
              </Text>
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
  fireIconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: "rgba(245, 158, 11, 0.15)",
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
  heroCard: {
    backgroundColor: "rgba(245, 158, 11, 0.08)",
    borderColor: "rgba(245, 158, 11, 0.3)",
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    marginBottom: 18,
  },
  heroTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  heroLabel: {
    fontSize: 11,
    color: "#F59E0B",
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  realReturnBadge: {
    backgroundColor: "rgba(16, 185, 129, 0.15)",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
  },
  realReturnText: {
    color: "#10B981",
    fontSize: 10,
    fontWeight: "700",
  },
  heroTargetRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 10,
    marginBottom: 12,
  },
  heroYear: {
    fontSize: 28,
    fontWeight: "900",
    color: "#FFFFFF",
  },
  heroAge: {
    fontSize: 14,
    color: "#94A3B8",
    fontWeight: "600",
  },
  progressContainer: {
    height: 8,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    borderRadius: 4,
    overflow: "hidden",
    marginBottom: 8,
  },
  progressBar: {
    height: "100%",
    backgroundColor: "#F59E0B",
    borderRadius: 4,
  },
  progressLabels: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  progressCurrent: {
    fontSize: 11,
    color: "#E2E8F0",
    fontWeight: "600",
  },
  progressGoal: {
    fontSize: 11,
    color: "#94A3B8",
  },
  sectionHeader: {
    fontSize: 11,
    fontWeight: "800",
    color: "#64748B",
    letterSpacing: 0.5,
    marginBottom: 10,
  },
  tierSelector: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 18,
  },
  tierTab: {
    flex: 1,
    backgroundColor: "rgba(255, 255, 255, 0.03)",
    borderColor: "rgba(255, 255, 255, 0.08)",
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 6,
    alignItems: "center",
  },
  tierTabActive: {
    backgroundColor: "rgba(245, 158, 11, 0.15)",
    borderColor: "#F59E0B",
  },
  tierTabText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#64748B",
    marginBottom: 2,
  },
  tierTabTextActive: {
    color: "#F59E0B",
  },
  tierAmountText: {
    fontSize: 12,
    fontWeight: "800",
    color: "#F8FAFC",
  },
  inputGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginBottom: 16,
  },
  inputCol: {
    width: "48%",
  },
  inputLabel: {
    fontSize: 11,
    color: "#94A3B8",
    marginBottom: 4,
    fontWeight: "600",
  },
  inputBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.12)",
    borderRadius: 10,
    paddingHorizontal: 10,
  },
  textInput: {
    flex: 1,
    color: "#F8FAFC",
    fontSize: 14,
    fontWeight: "700",
    paddingVertical: 8,
  },
  unitText: {
    fontSize: 11,
    color: "#64748B",
    fontWeight: "600",
  },
  insightBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "rgba(16, 185, 129, 0.08)",
    borderColor: "rgba(16, 185, 129, 0.25)",
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
  },
  insightText: {
    fontSize: 12,
    color: "#A7F3D0",
    fontWeight: "600",
    flex: 1,
  },
});

