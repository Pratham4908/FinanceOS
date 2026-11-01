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
  calculateInflationTimeline,
  BENCHMARK_PRICES,
} from "../lib/inflationSimulator";

interface InflationErosionModalProps {
  visible: boolean;
  onClose: () => void;
  initialPrincipal?: number;
}

export const InflationErosionModal: React.FC<InflationErosionModalProps> = ({
  visible,
  onClose,
  initialPrincipal = 100000,
}) => {
  const [principal, setPrincipal] = useState<number>(initialPrincipal > 0 ? initialPrincipal : 100000);
  const [inflationRate, setInflationRate] = useState<number>(6.0);
  const [selectedHorizonYears, setSelectedHorizonYears] = useState<number>(10);

  const report = useMemo(
    () => calculateInflationTimeline(principal, inflationRate),
    [principal, inflationRate]
  );

  const selectedProj = useMemo(
    () => report.timeline.find((t) => t.years === selectedHorizonYears) || report.timeline[3],
    [report, selectedHorizonYears]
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
                <Ionicons name="trending-down" size={20} color="#F97316" />
              </View>
              <View>
                <Text style={styles.title}>INFLATION EROSION SIMULATOR</Text>
                <Text style={styles.subtitle}>The "Chai-Wala Index" & Purchasing Power</Text>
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
            {/* Hero Value Degradation Banner */}
            <View style={styles.heroBanner}>
              <View style={styles.heroTop}>
                <Text style={styles.heroLabel}>
                  BUYING POWER AFTER {selectedHorizonYears} YEARS
                </Text>
                <View style={styles.lossBadge}>
                  <Text style={styles.lossBadgeText}>-{selectedProj.purchasingPowerLossPct}% Erosion</Text>
                </View>
              </View>

              <Text style={styles.heroAmount}>
                ₹{selectedProj.futureValueInPresentTerms.toLocaleString("en-IN")}
              </Text>
              <Text style={styles.heroDesc}>
                What ₹{principal.toLocaleString("en-IN")} in cash will feel like in real present value at {inflationRate}% CPI.
              </Text>
            </View>

            {/* Time Horizon Selector */}
            <Text style={styles.sectionTitle}>SELECT TIME HORIZON</Text>
            <View style={styles.horizonSelector}>
              {[1, 3, 5, 10, 15, 20].map((yrs) => (
                <Pressable
                  key={yrs}
                  onPress={() => {
                    triggerHaptic();
                    setSelectedHorizonYears(yrs);
                  }}
                  style={[
                    styles.horizonChip,
                    selectedHorizonYears === yrs && styles.horizonChipActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.horizonText,
                      selectedHorizonYears === yrs && styles.horizonTextActive,
                    ]}
                  >
                    {yrs}y
                  </Text>
                </Pressable>
              ))}
            </View>

            {/* Chai-Wala & Commodity Index */}
            <Text style={styles.sectionTitle}>REAL-WORLD BASKET AFFORDABILITY</Text>
            <View style={styles.commodityGrid}>
              <View style={styles.commodityCard}>
                <View style={styles.commodityIcon}>
                  <Ionicons name="cafe" size={18} color="#F59E0B" />
                </View>
                <Text style={styles.commodityName}>Cups of Chai</Text>
                <Text style={styles.commodityToday}>
                  Today: {Math.floor(principal / BENCHMARK_PRICES.cupOfChai).toLocaleString("en-IN")}
                </Text>
                <Text style={styles.commodityFuture}>
                  In {selectedHorizonYears}y: {selectedProj.chaiCupsPurchasable.toLocaleString("en-IN")}
                </Text>
              </View>

              <View style={styles.commodityCard}>
                <View style={styles.commodityIcon}>
                  <Ionicons name="speedometer" size={18} color="#3B82F6" />
                </View>
                <Text style={styles.commodityName}>Petrol (Liters)</Text>
                <Text style={styles.commodityToday}>
                  Today: {Math.floor(principal / BENCHMARK_PRICES.literOfPetrol).toLocaleString("en-IN")}L
                </Text>
                <Text style={styles.commodityFuture}>
                  In {selectedHorizonYears}y: {selectedProj.petrolLitersPurchasable}L
                </Text>
              </View>

              <View style={styles.commodityCard}>
                <View style={styles.commodityIcon}>
                  <Ionicons name="diamond" size={18} color="#FBBF24" />
                </View>
                <Text style={styles.commodityName}>24K Gold (g)</Text>
                <Text style={styles.commodityToday}>
                  Today: {(principal / BENCHMARK_PRICES.gramOfGold).toFixed(1)}g
                </Text>
                <Text style={styles.commodityFuture}>
                  In {selectedHorizonYears}y: {selectedProj.goldGramsPurchasable}g
                </Text>
              </View>
            </View>

            {/* Asset Divergence Card: Cash vs FD vs Nifty */}
            <Text style={styles.sectionTitle}>ASSET TRAJECTORY DIVERGENCE</Text>
            <View style={styles.divergenceCard}>
              <View style={styles.divergenceRow}>
                <View style={styles.divergenceLeft}>
                  <View style={[styles.dot, { backgroundColor: "#EF4444" }]} />
                  <Text style={styles.divergenceLabel}>Idle Cash (0%)</Text>
                </View>
                <Text style={[styles.divergenceVal, { color: "#EF4444" }]}>
                  ₹{selectedProj.futureValueInPresentTerms.toLocaleString("en-IN")} (Real)
                </Text>
              </View>

              <View style={styles.divergenceRow}>
                <View style={styles.divergenceLeft}>
                  <View style={[styles.dot, { backgroundColor: "#F59E0B" }]} />
                  <Text style={styles.divergenceLabel}>Fixed Deposit (7%)</Text>
                </View>
                <Text style={[styles.divergenceVal, { color: "#F59E0B" }]}>
                  ₹{selectedProj.investedFdValue.toLocaleString("en-IN")}
                </Text>
              </View>

              <View style={styles.divergenceRow}>
                <View style={styles.divergenceLeft}>
                  <View style={[styles.dot, { backgroundColor: "#10B981" }]} />
                  <Text style={styles.divergenceLabel}>Nifty 50 SIP (12%)</Text>
                </View>
                <Text style={[styles.divergenceVal, { color: "#10B981" }]}>
                  ₹{selectedProj.investedEquityValue.toLocaleString("en-IN")}
                </Text>
              </View>
            </View>

            {/* Interactive Inputs */}
            <View style={styles.inputRow}>
              <View style={styles.inputCol}>
                <Text style={styles.inputLabel}>Cash Amount (₹)</Text>
                <TextInput
                  style={styles.textInput}
                  keyboardType="numeric"
                  value={String(principal)}
                  onChangeText={(v) => setPrincipal(Number(v.replace(/[^0-9]/g, "")) || 0)}
                />
              </View>

              <View style={styles.inputCol}>
                <Text style={styles.inputLabel}>Inflation Rate (% CPI)</Text>
                <TextInput
                  style={styles.textInput}
                  keyboardType="numeric"
                  value={String(inflationRate)}
                  onChangeText={(v) => setInflationRate(Number(v.replace(/[^0-9.]/g, "")) || 6)}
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
    backgroundColor: "rgba(249, 115, 22, 0.15)",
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
    backgroundColor: "rgba(249, 115, 22, 0.08)",
    borderWidth: 1,
    borderColor: "rgba(249, 115, 22, 0.3)",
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
    color: "#F97316",
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  lossBadge: {
    backgroundColor: "rgba(239, 68, 68, 0.15)",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  lossBadgeText: {
    color: "#EF4444",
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
  horizonSelector: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 16,
  },
  horizonChip: {
    flex: 1,
    backgroundColor: "rgba(255, 255, 255, 0.03)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    borderRadius: 10,
    paddingVertical: 8,
    alignItems: "center",
  },
  horizonChipActive: {
    backgroundColor: "rgba(249, 115, 22, 0.2)",
    borderColor: "#F97316",
  },
  horizonText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#94A3B8",
  },
  horizonTextActive: {
    color: "#F97316",
  },
  commodityGrid: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 16,
  },
  commodityCard: {
    flex: 1,
    backgroundColor: "rgba(255, 255, 255, 0.03)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.06)",
    borderRadius: 12,
    padding: 10,
    alignItems: "center",
  },
  commodityIcon: {
    marginBottom: 6,
  },
  commodityName: {
    fontSize: 10,
    fontWeight: "700",
    color: "#E2E8F0",
    marginBottom: 4,
  },
  commodityToday: {
    fontSize: 9,
    color: "#94A3B8",
    marginBottom: 2,
  },
  commodityFuture: {
    fontSize: 10,
    fontWeight: "800",
    color: "#EF4444",
  },
  divergenceCard: {
    backgroundColor: "rgba(255, 255, 255, 0.03)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.06)",
    borderRadius: 12,
    padding: 12,
    gap: 10,
    marginBottom: 16,
  },
  divergenceRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  divergenceLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  divergenceLabel: {
    fontSize: 12,
    color: "#94A3B8",
    fontWeight: "600",
  },
  divergenceVal: {
    fontSize: 12,
    fontWeight: "800",
  },
  inputRow: {
    flexDirection: "row",
    gap: 12,
  },
  inputCol: {
    flex: 1,
  },
  inputLabel: {
    fontSize: 10,
    color: "#94A3B8",
    marginBottom: 4,
    fontWeight: "600",
  },
  textInput: {
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.12)",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    color: "#F8FAFC",
    fontSize: 13,
    fontWeight: "700",
  },
});

