import React, { useState } from "react";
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
  compareTaxRegimes,
  TaxRegimeComparison,
} from "../lib/taxCalculator";

interface IncomeTaxComparatorModalProps {
  visible: boolean;
  onClose: () => void;
  defaultAnnualIncome?: number;
}

export const IncomeTaxComparatorModal: React.FC<IncomeTaxComparatorModalProps> = ({
  visible,
  onClose,
  defaultAnnualIncome = 1500000,
}) => {
  const [incomeStr, setIncomeStr] = useState(String(defaultAnnualIncome));
  const [sec80C, setSec80C] = useState("150000");
  const [hra, setHra] = useState("120000");
  const [showAdvancedDeductions, setShowAdvancedDeductions] = useState(false);

  const parsedIncome = parseFloat(incomeStr) || 0;
  const comparison: TaxRegimeComparison = compareTaxRegimes(parsedIncome, {
    section80C: parseFloat(sec80C) || 0,
    hraExemption: parseFloat(hra) || 0,
  });

  const handlePresetSelect = (amt: number) => {
    try {
      if (Platform.OS !== "web") {
        void Haptics.selectionAsync();
      }
    } catch {}
    setIncomeStr(String(amt));
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContainer}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <View style={styles.iconCircle}>
                <Ionicons name="calculator" size={20} color="#10B981" />
              </View>
              <View>
                <Text style={styles.title}>INCOME TAX REGIME COMPARATOR</Text>
                <Text style={styles.subtitle}>FY 2024-25 / FY 2025-26 • Old vs New Regime</Text>
              </View>
            </View>

            <Pressable onPress={onClose} style={styles.closeBtn} hitSlop={12}>
              <Ionicons name="close" size={20} color="#94A3B8" />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
            {/* Income Input Section */}
            <View style={styles.incomeCard}>
              <Text style={styles.cardLabel}>GROSS ANNUAL SALARY / CTC (₹)</Text>
              <TextInput
                value={incomeStr}
                onChangeText={setIncomeStr}
                keyboardType="numeric"
                placeholder="1500000"
                placeholderTextColor="#64748B"
                style={styles.incomeInput}
              />

              {/* Quick CTC presets */}
              <View style={styles.presetsRow}>
                {[1000000, 1500000, 2000000, 2500000].map((preset) => (
                  <Pressable
                    key={preset}
                    onPress={() => handlePresetSelect(preset)}
                    style={[
                      styles.presetChip,
                      parsedIncome === preset && styles.presetChipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.presetText,
                        parsedIncome === preset && styles.presetTextActive,
                      ]}
                    >
                      ₹{preset / 100000}L
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            {/* Recommendation Banner */}
            <View style={styles.verdictBanner}>
              <View style={styles.verdictTop}>
                <View style={styles.verdictBadge}>
                  <Ionicons name="sparkles" size={12} color="#000000" />
                  <Text style={styles.verdictBadgeText}>
                    RECOMMENDED: {comparison.recommendedRegime.toUpperCase()} REGIME
                  </Text>
                </View>
                <Text style={styles.verdictSavings}>
                  Saves ₹{comparison.annualTaxDifference.toLocaleString("en-IN")}/yr
                </Text>
              </View>
              <Text style={styles.verdictNoteText}>{comparison.verdictNote}</Text>
            </View>

            {/* Side-by-side Comparison Cards */}
            <View style={styles.dualRegimeRow}>
              {/* New Regime Card */}
              <View
                style={[
                  styles.regimeCard,
                  comparison.recommendedRegime === "new" && styles.regimeCardWinner,
                ]}
              >
                <View style={styles.regimeHeader}>
                  <Text style={styles.regimeName}>NEW REGIME</Text>
                  {comparison.recommendedRegime === "new" && (
                    <Text style={styles.winnerTag}>BEST PICK</Text>
                  )}
                </View>
                <Text style={styles.taxPayable}>
                  ₹{comparison.newRegime.totalTaxPayable.toLocaleString("en-IN")}
                </Text>
                <Text style={styles.taxSub}>Tax Payable / Year</Text>

                <View style={styles.detailsList}>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Std. Deduction</Text>
                    <Text style={styles.detailVal}>₹75,000</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Monthly In-Hand</Text>
                    <Text style={[styles.detailVal, { color: "#34D399", fontWeight: "900" }]}>
                      ₹{comparison.newRegime.monthlyTakeHome.toLocaleString("en-IN")}
                    </Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Effective Rate</Text>
                    <Text style={styles.detailVal}>{comparison.newRegime.effectiveTaxRate}%</Text>
                  </View>
                </View>
              </View>

              {/* Old Regime Card */}
              <View
                style={[
                  styles.regimeCard,
                  comparison.recommendedRegime === "old" && styles.regimeCardWinner,
                ]}
              >
                <View style={styles.regimeHeader}>
                  <Text style={styles.regimeName}>OLD REGIME</Text>
                  {comparison.recommendedRegime === "old" && (
                    <Text style={styles.winnerTag}>BEST PICK</Text>
                  )}
                </View>
                <Text style={styles.taxPayable}>
                  ₹{comparison.oldRegime.totalTaxPayable.toLocaleString("en-IN")}
                </Text>
                <Text style={styles.taxSub}>Tax Payable / Year</Text>

                <View style={styles.detailsList}>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Exemptions</Text>
                    <Text style={styles.detailVal}>
                      ₹{(comparison.oldRegime.totalExemptions / 1000).toFixed(0)}k
                    </Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Monthly In-Hand</Text>
                    <Text style={[styles.detailVal, { color: "#34D399", fontWeight: "900" }]}>
                      ₹{comparison.oldRegime.monthlyTakeHome.toLocaleString("en-IN")}
                    </Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Effective Rate</Text>
                    <Text style={styles.detailVal}>{comparison.oldRegime.effectiveTaxRate}%</Text>
                  </View>
                </View>
              </View>
            </View>

            {/* Custom Old Regime Deductions Section */}
            <View style={styles.deductionsCard}>
              <Pressable
                onPress={() => setShowAdvancedDeductions(!showAdvancedDeductions)}
                style={styles.deductionsToggle}
              >
                <Text style={styles.deductionsTitle}>
                  CUSTOM OLD REGIME DEDUCTIONS (80C, HRA)
                </Text>
                <Ionicons
                  name={showAdvancedDeductions ? "chevron-up" : "chevron-down"}
                  size={16}
                  color="#94A3B8"
                />
              </Pressable>

              {showAdvancedDeductions && (
                <View style={styles.inputsBox}>
                  <View style={styles.fieldBox}>
                    <Text style={styles.fieldLabel}>SECTION 80C (EPF, PPF, ELSS, LIFE INS)</Text>
                    <TextInput
                      value={sec80C}
                      onChangeText={setSec80C}
                      keyboardType="numeric"
                      style={styles.fieldInput}
                    />
                  </View>

                  <View style={styles.fieldBox}>
                    <Text style={styles.fieldLabel}>HRA EXEMPTION (HOUSE RENT)</Text>
                    <TextInput
                      value={hra}
                      onChangeText={setHra}
                      keyboardType="numeric"
                      style={styles.fieldInput}
                    />
                  </View>
                </View>
              )}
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
    maxHeight: "92%",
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
    backgroundColor: "rgba(16, 185, 129, 0.14)",
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 15,
    fontWeight: "900",
    color: "#FFFFFF",
    letterSpacing: 0.6,
  },
  subtitle: {
    fontSize: 11,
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
  incomeCard: {
    backgroundColor: "#111827",
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    gap: 8,
  },
  cardLabel: {
    fontSize: 10,
    fontWeight: "800",
    color: "#64748B",
    letterSpacing: 0.5,
  },
  incomeInput: {
    fontSize: 24,
    fontWeight: "900",
    color: "#34D399",
    paddingVertical: 2,
  },
  presetsRow: {
    flexDirection: "row",
    gap: 6,
    marginTop: 4,
  },
  presetChip: {
    flex: 1,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: "rgba(255, 255, 255, 0.04)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    alignItems: "center",
    justifyContent: "center",
  },
  presetChipActive: {
    backgroundColor: "rgba(16, 185, 129, 0.15)",
    borderColor: "#10B981",
  },
  presetText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#94A3B8",
  },
  presetTextActive: {
    color: "#34D399",
    fontWeight: "800",
  },
  verdictBanner: {
    backgroundColor: "#0D131F",
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: "rgba(16, 185, 129, 0.25)",
    gap: 8,
  },
  verdictTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  verdictBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "#10B981",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  verdictBadgeText: {
    fontSize: 10,
    fontWeight: "900",
    color: "#000000",
  },
  verdictSavings: {
    fontSize: 12,
    fontWeight: "800",
    color: "#34D399",
  },
  verdictNoteText: {
    fontSize: 11,
    color: "#CBD5E1",
    lineHeight: 16,
  },
  dualRegimeRow: {
    flexDirection: "row",
    gap: 10,
  },
  regimeCard: {
    flex: 1,
    backgroundColor: "#111827",
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.06)",
    gap: 4,
  },
  regimeCardWinner: {
    borderColor: "#10B981",
    backgroundColor: "#0D1B1B",
  },
  regimeHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  regimeName: {
    fontSize: 11,
    fontWeight: "900",
    color: "#FFFFFF",
  },
  winnerTag: {
    fontSize: 8,
    fontWeight: "900",
    color: "#10B981",
    backgroundColor: "rgba(16, 185, 129, 0.2)",
    paddingHorizontal: 4,
    paddingVertical: 2,
    borderRadius: 4,
  },
  taxPayable: {
    fontSize: 18,
    fontWeight: "900",
    color: "#F87171",
    marginTop: 4,
  },
  taxSub: {
    fontSize: 9,
    color: "#64748B",
  },
  detailsList: {
    marginTop: 8,
    gap: 4,
    borderTopWidth: 1,
    borderTopColor: "rgba(255, 255, 255, 0.06)",
    paddingTop: 8,
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  detailLabel: {
    fontSize: 10,
    color: "#94A3B8",
  },
  detailVal: {
    fontSize: 10,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  deductionsCard: {
    backgroundColor: "#111827",
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.06)",
    gap: 10,
  },
  deductionsToggle: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  deductionsTitle: {
    fontSize: 10,
    fontWeight: "800",
    color: "#64748B",
    letterSpacing: 0.5,
  },
  inputsBox: {
    gap: 10,
    paddingTop: 6,
  },
  fieldBox: {
    gap: 4,
  },
  fieldLabel: {
    fontSize: 9,
    fontWeight: "800",
    color: "#94A3B8",
  },
  fieldInput: {
    backgroundColor: "#0D131F",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    color: "#FFFFFF",
    fontSize: 12,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
  },
});

