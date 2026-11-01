import React, { useState } from "react";
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import * as Haptics from "expo-haptics";
import { Ionicons } from "@expo/vector-icons";
import {
  calculatePayoffSimulation,
  DebtItem,
  SAMPLE_DEBTS,
} from "../lib/debtStrategy";

interface DebtPayoffStrategyModalProps {
  visible: boolean;
  onClose: () => void;
  debts?: DebtItem[];
}

export const DebtPayoffStrategyModal: React.FC<DebtPayoffStrategyModalProps> = ({
  visible,
  onClose,
  debts = SAMPLE_DEBTS,
}) => {
  const [strategy, setStrategy] = useState<"snowball" | "avalanche">("avalanche");
  const [extraPayment, setExtraPayment] = useState<number>(3000);

  const simulation = calculatePayoffSimulation(debts, strategy, extraPayment);

  const handleSelectStrategy = (mode: "snowball" | "avalanche") => {
    try {
      if (Platform.OS !== "web") {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
    } catch {}
    setStrategy(mode);
  };

  const handleSelectExtra = (amount: number) => {
    try {
      if (Platform.OS !== "web") {
        void Haptics.selectionAsync();
      }
    } catch {}
    setExtraPayment(amount);
  };

  const sortedDebts = [...debts].sort((a, b) => {
    if (strategy === "snowball") return a.balance - b.balance;
    return b.apr - a.apr;
  });

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContainer}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <View style={styles.iconCircle}>
                <Ionicons name="flame" size={20} color="#F43F5E" />
              </View>
              <View>
                <Text style={styles.title}>DEBT FREEDOM ACCELERATOR</Text>
                <Text style={styles.subtitle}>Snowball vs. Avalanche Elimination</Text>
              </View>
            </View>

            <Pressable onPress={onClose} style={styles.closeBtn} hitSlop={12}>
              <Ionicons name="close" size={20} color="#94A3B8" />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
            {/* Strategy Selector Toggle */}
            <View style={styles.strategyToggleBox}>
              <Pressable
                onPress={() => handleSelectStrategy("avalanche")}
                style={[
                  styles.strategyBtn,
                  strategy === "avalanche" && styles.strategyBtnActive,
                ]}
              >
                <Ionicons
                  name="shield"
                  size={14}
                  color={strategy === "avalanche" ? "#38BDF8" : "#94A3B8"}
                />
                <Text
                  style={[
                    styles.strategyBtnText,
                    strategy === "avalanche" && styles.strategyBtnTextActive,
                  ]}
                >
                  Avalanche (Highest APR)
                </Text>
              </Pressable>

              <Pressable
                onPress={() => handleSelectStrategy("snowball")}
                style={[
                  styles.strategyBtn,
                  strategy === "snowball" && styles.strategyBtnActiveSnow,
                ]}
              >
                <Ionicons
                  name="snow"
                  size={14}
                  color={strategy === "snowball" ? "#EC4899" : "#94A3B8"}
                />
                <Text
                  style={[
                    styles.strategyBtnText,
                    strategy === "snowball" && { color: "#EC4899", fontWeight: "900" },
                  ]}
                >
                  Snowball (Lowest Balance)
                </Text>
              </Pressable>
            </View>

            {/* Debt-Free Hero Timeline Banner */}
            <View style={styles.heroBanner}>
              <View style={styles.heroLeft}>
                <Text style={styles.heroLabel}>PROJECTED DEBT-FREE DATE</Text>
                <Text style={styles.heroDate}>{simulation.debtFreeDate}</Text>
                <Text style={styles.heroSub}>
                  {simulation.totalMonths} months to total debt freedom ({simulation.monthsSaved} mos faster!)
                </Text>
              </View>

              <View style={styles.savingsPill}>
                <Text style={styles.savingsLabel}>INTEREST SAVED</Text>
                <Text style={styles.savingsValue}>
                  ₹{simulation.interestSavedComparedToMinimums.toLocaleString("en-IN")}
                </Text>
              </View>
            </View>

            {/* Extra Monthly Payment Accelerator */}
            <View style={styles.extraSection}>
              <Text style={styles.sectionHeader}>EXTRA MONTHLY ACCELERATOR</Text>
              <View style={styles.extraRow}>
                {[1000, 3000, 5000, 10000].map((amt) => {
                  const isSelected = extraPayment === amt;
                  return (
                    <Pressable
                      key={amt}
                      onPress={() => handleSelectExtra(amt)}
                      style={[
                        styles.extraChip,
                        isSelected && styles.extraChipActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.extraChipText,
                          isSelected && styles.extraChipTextActive,
                        ]}
                      >
                        +₹{(amt / 1000)}k/mo
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Debt Elimination Priority Order */}
            <View style={styles.debtsListSection}>
              <Text style={styles.sectionHeader}>
                ELIMINATION TARGET ORDER ({sortedDebts.length})
              </Text>

              {sortedDebts.map((debt, idx) => (
                <View key={debt.id} style={styles.debtCard}>
                  <View style={styles.debtHeaderRow}>
                    <View style={styles.debtIndexBadge}>
                      <Text style={styles.debtIndexText}>#{idx + 1}</Text>
                    </View>
                    <View style={styles.debtTitleBox}>
                      <Text style={styles.debtName}>{debt.name}</Text>
                      <Text style={styles.debtApr}>
                        APR: {debt.apr}% • Min: ₹{debt.minimumMonthlyPayment}/mo
                      </Text>
                    </View>
                    <Text style={styles.debtBalance}>
                      ₹{debt.balance.toLocaleString("en-IN")}
                    </Text>
                  </View>
                </View>
              ))}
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
    backgroundColor: "rgba(0, 0, 0, 0.78)",
    justifyContent: "flex-end",
  },
  modalContainer: {
    backgroundColor: "#0A0E17",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    maxHeight: "90%",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)",
    paddingTop: 18,
    paddingHorizontal: 16,
    paddingBottom: Platform.OS === "ios" ? 36 : 22,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: "rgba(244, 63, 94, 0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 16,
    fontWeight: "900",
    color: "#FFFFFF",
    letterSpacing: 0.6,
  },
  subtitle: {
    fontSize: 12,
    color: "#94A3B8",
    marginTop: 2,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    alignItems: "center",
    justifyContent: "center",
  },
  scrollContent: {
    paddingBottom: 24,
    gap: 14,
  },
  strategyToggleBox: {
    flexDirection: "row",
    backgroundColor: "#0D131F",
    borderRadius: 12,
    padding: 3,
    gap: 4,
  },
  strategyBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 9,
    borderRadius: 10,
  },
  strategyBtnActive: {
    backgroundColor: "rgba(56, 189, 248, 0.18)",
    borderWidth: 1,
    borderColor: "#38BDF8",
  },
  strategyBtnActiveSnow: {
    backgroundColor: "rgba(236, 72, 153, 0.18)",
    borderWidth: 1,
    borderColor: "#EC4899",
  },
  strategyBtnText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#94A3B8",
  },
  strategyBtnTextActive: {
    color: "#38BDF8",
    fontWeight: "900",
  },
  heroBanner: {
    flexDirection: "row",
    backgroundColor: "#111827",
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: "rgba(244, 63, 94, 0.2)",
    alignItems: "center",
    justifyContent: "space-between",
  },
  heroLeft: {
    flex: 1,
  },
  heroLabel: {
    fontSize: 9,
    fontWeight: "800",
    color: "#94A3B8",
    letterSpacing: 0.5,
  },
  heroDate: {
    fontSize: 22,
    fontWeight: "900",
    color: "#F43F5E",
    marginTop: 2,
  },
  heroSub: {
    fontSize: 11,
    color: "#34D399",
    marginTop: 4,
    fontWeight: "600",
  },
  savingsPill: {
    backgroundColor: "rgba(16, 185, 129, 0.12)",
    borderWidth: 1,
    borderColor: "rgba(16, 185, 129, 0.3)",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    alignItems: "center",
  },
  savingsLabel: {
    fontSize: 8,
    fontWeight: "800",
    color: "#94A3B8",
  },
  savingsValue: {
    fontSize: 14,
    fontWeight: "900",
    color: "#34D399",
    marginTop: 2,
  },
  extraSection: {
    gap: 8,
  },
  sectionHeader: {
    fontSize: 10,
    fontWeight: "800",
    color: "#64748B",
    letterSpacing: 0.5,
  },
  extraRow: {
    flexDirection: "row",
    gap: 8,
  },
  extraChip: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: "rgba(255, 255, 255, 0.04)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    alignItems: "center",
    justifyContent: "center",
  },
  extraChipActive: {
    backgroundColor: "#F43F5E",
    borderColor: "#F43F5E",
  },
  extraChipText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#CBD5E1",
  },
  extraChipTextActive: {
    color: "#FFFFFF",
    fontWeight: "900",
  },
  debtsListSection: {
    gap: 8,
  },
  debtCard: {
    backgroundColor: "#0D131F",
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.05)",
  },
  debtHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  debtIndexBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: "rgba(244, 63, 94, 0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  debtIndexText: {
    fontSize: 11,
    fontWeight: "900",
    color: "#F43F5E",
  },
  debtTitleBox: {
    flex: 1,
  },
  debtName: {
    fontSize: 13,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  debtApr: {
    fontSize: 10,
    color: "#94A3B8",
    marginTop: 2,
  },
  debtBalance: {
    fontSize: 14,
    fontWeight: "900",
    color: "#F87171",
  },
});

