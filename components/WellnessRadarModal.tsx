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
  computeWellnessBreakdown,
  WellnessEvaluation,
  WellnessPillar,
} from "../lib/wellnessScore";

interface WellnessRadarModalProps {
  visible: boolean;
  onClose: () => void;
  monthlyIncome?: number;
  monthlySavings?: number;
  totalDebt?: number;
  liquidCash?: number;
  monthlyExpenses?: number;
  isOverBudget?: boolean;
  investmentTotal?: number;
}

export const WellnessRadarModal: React.FC<WellnessRadarModalProps> = ({
  visible,
  onClose,
  monthlyIncome = 85000,
  monthlySavings = 28000,
  totalDebt = 12000,
  liquidCash = 145000,
  monthlyExpenses = 42000,
  isOverBudget = false,
  investmentTotal = 120000,
}) => {
  const [selectedPillarId, setSelectedPillarId] = useState<string>("savings");

  const evaluation: WellnessEvaluation = computeWellnessBreakdown({
    monthlyIncome,
    monthlySavings,
    totalDebt,
    liquidCash,
    monthlyExpenses,
    isOverBudget,
    investmentTotal,
  });

  const selectedPillar =
    evaluation.pillars.find((p) => p.id === selectedPillarId) ||
    evaluation.pillars[0];

  const handleSelectPillar = (pillar: WellnessPillar) => {
    try {
      if (Platform.OS !== "web") {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
    } catch {}
    setSelectedPillarId(pillar.id);
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContainer}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <View style={styles.iconCircle}>
                <Ionicons name="analytics" size={20} color="#10B981" />
              </View>
              <View>
                <Text style={styles.title}>WELLNESS RADAR</Text>
                <Text style={styles.subtitle}>5-Pillar Financial Fortitude</Text>
              </View>
            </View>

            <Pressable
              onPress={onClose}
              style={({ pressed }) => [
                styles.closeButton,
                pressed && { opacity: 0.7 },
              ]}
              hitSlop={12}
            >
              <Ionicons name="close" size={20} color="#94A3B8" />
            </Pressable>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            {/* Overall Score Badge Card */}
            <View style={styles.scoreHeroCard}>
              <View style={styles.scoreBadgeBox}>
                <Text style={styles.scoreNumber}>{evaluation.overallScore}</Text>
                <Text style={styles.scoreDenominator}>/ 100</Text>
              </View>

              <View style={styles.scoreDetailsBox}>
                <View style={styles.gradeTag}>
                  <Text style={styles.gradeText}>Grade {evaluation.grade}</Text>
                </View>
                <Text style={styles.summaryTitle}>{evaluation.summary}</Text>
                <Text style={styles.summarySub}>
                  Computed across 5 core wealth metrics: savings velocity, debt, runway, budget, and capital growth.
                </Text>
              </View>
            </View>

            {/* Radar Center Visualizer */}
            <View style={styles.radarVisualCard}>
              <Text style={styles.sectionHeader}>FINANCIAL BALANCE RADAR</Text>
              <View style={styles.concentricContainer}>
                {/* Concentric target circles */}
                <View style={[styles.targetRing, { width: 220, height: 220, borderRadius: 110, borderColor: "rgba(255,255,255,0.06)" }]} />
                <View style={[styles.targetRing, { width: 160, height: 160, borderRadius: 80, borderColor: "rgba(255,255,255,0.1)" }]} />
                <View style={[styles.targetRing, { width: 100, height: 100, borderRadius: 50, borderColor: "rgba(255,255,255,0.15)" }]} />

                {/* Center Core */}
                <View style={styles.radarCore}>
                  <Ionicons name="shield-checkmark" size={20} color="#10B981" />
                </View>

                {/* 5-Axis Radar Nodes positioned in circle */}
                {evaluation.pillars.map((pillar, idx) => {
                  const angle = (idx * 72 - 90) * (Math.PI / 180);
                  const radius = 88;
                  const x = radius * Math.cos(angle);
                  const y = radius * Math.sin(angle);
                  const isSelected = pillar.id === selectedPillarId;

                  return (
                    <Pressable
                      key={pillar.id}
                      onPress={() => handleSelectPillar(pillar)}
                      style={[
                        styles.radarNode,
                        {
                          transform: [{ translateX: x }, { translateY: y }],
                          backgroundColor: isSelected ? pillar.color : "#161E2E",
                          borderColor: pillar.color,
                        },
                      ]}
                    >
                      <Ionicons
                        name={pillar.icon as any}
                        size={14}
                        color={isSelected ? "#000" : pillar.color}
                      />
                      <View style={styles.nodeScoreBadge}>
                        <Text style={styles.nodeScoreText}>{pillar.score}</Text>
                      </View>
                    </Pressable>
                  );
                })}
              </View>

              {/* Radar Legend */}
              <View style={styles.legendRow}>
                {evaluation.pillars.map((pillar) => (
                  <Pressable
                    key={pillar.id}
                    onPress={() => handleSelectPillar(pillar)}
                    style={[
                      styles.legendChip,
                      pillar.id === selectedPillarId && {
                        borderColor: pillar.color,
                        backgroundColor: "rgba(255,255,255,0.06)",
                      },
                    ]}
                  >
                    <View style={[styles.legendDot, { backgroundColor: pillar.color }]} />
                    <Text style={styles.legendLabel}>{pillar.name}</Text>
                  </Pressable>
                ))}
              </View>
            </View>

            {/* Selected Pillar Micro-Coaching Card */}
            <View style={[styles.selectedPillarCard, { borderLeftColor: selectedPillar.color }]}>
              <View style={styles.pillarHeaderRow}>
                <View style={styles.pillarNameBox}>
                  <View style={[styles.pillarIconCircle, { backgroundColor: selectedPillar.color + "22" }]}>
                    <Ionicons name={selectedPillar.icon as any} size={18} color={selectedPillar.color} />
                  </View>
                  <Text style={styles.selectedPillarTitle}>{selectedPillar.name}</Text>
                </View>
                <View style={[styles.pillarStatusTag, { backgroundColor: selectedPillar.color + "22" }]}>
                  <Text style={[styles.pillarStatusText, { color: selectedPillar.color }]}>
                    {selectedPillar.status} • {selectedPillar.score}/100
                  </Text>
                </View>
              </View>

              {/* Pillar Progress Bar */}
              <View style={styles.barTrack}>
                <View
                  style={[
                    styles.barFill,
                    {
                      width: `${selectedPillar.score}%`,
                      backgroundColor: selectedPillar.color,
                    },
                  ]}
                />
              </View>

              {/* Coaching Tip */}
              <View style={styles.tipBox}>
                <Ionicons name="sparkles" size={14} color="#F59E0B" />
                <Text style={styles.tipText}>{selectedPillar.tip}</Text>
              </View>
            </View>

            {/* 5-Pillar Score Breakdown List */}
            <View style={styles.breakdownListCard}>
              <Text style={styles.sectionHeader}>ALL PILLAR SCORES</Text>
              {evaluation.pillars.map((pillar) => (
                <Pressable
                  key={pillar.id}
                  onPress={() => handleSelectPillar(pillar)}
                  style={[
                    styles.pillarRow,
                    pillar.id === selectedPillarId && styles.pillarRowActive,
                  ]}
                >
                  <View style={styles.pillarRowLeft}>
                    <View style={[styles.rowDot, { backgroundColor: pillar.color }]} />
                    <Text style={styles.rowName}>{pillar.name}</Text>
                  </View>
                  <View style={styles.pillarRowRight}>
                    <Text style={styles.rowScore}>{pillar.score}</Text>
                    <Ionicons name="chevron-forward" size={14} color="#64748B" />
                  </View>
                </Pressable>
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
    paddingTop: 20,
    paddingHorizontal: 20,
    paddingBottom: Platform.OS === "ios" ? 40 : 24,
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
  closeButton: {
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
  scoreHeroCard: {
    flexDirection: "row",
    backgroundColor: "#111827",
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: "rgba(16, 185, 129, 0.25)",
    alignItems: "center",
    gap: 16,
  },
  scoreBadgeBox: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: "rgba(16, 185, 129, 0.12)",
    borderWidth: 2,
    borderColor: "#10B981",
    alignItems: "center",
    justifyContent: "center",
  },
  scoreNumber: {
    fontSize: 26,
    fontWeight: "900",
    color: "#10B981",
    lineHeight: 30,
  },
  scoreDenominator: {
    fontSize: 10,
    color: "#6EE7B7",
    fontWeight: "700",
  },
  scoreDetailsBox: {
    flex: 1,
  },
  gradeTag: {
    alignSelf: "flex-start",
    backgroundColor: "rgba(16, 185, 129, 0.2)",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginBottom: 4,
  },
  gradeText: {
    color: "#34D399",
    fontSize: 11,
    fontWeight: "800",
  },
  summaryTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: "#F8FAFC",
  },
  summarySub: {
    fontSize: 11,
    color: "#94A3B8",
    marginTop: 4,
    lineHeight: 15,
  },
  radarVisualCard: {
    backgroundColor: "#111827",
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    alignItems: "center",
  },
  sectionHeader: {
    alignSelf: "flex-start",
    fontSize: 11,
    fontWeight: "800",
    color: "#64748B",
    letterSpacing: 0.8,
    marginBottom: 12,
  },
  concentricContainer: {
    width: 240,
    height: 240,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  targetRing: {
    position: "absolute",
    borderWidth: 1,
    borderStyle: "dashed",
  },
  radarCore: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(16, 185, 129, 0.18)",
    borderWidth: 1.5,
    borderColor: "#10B981",
    alignItems: "center",
    justifyContent: "center",
  },
  radarNode: {
    position: "absolute",
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.4,
    shadowRadius: 4,
    elevation: 4,
  },
  nodeScoreBadge: {
    position: "absolute",
    top: -6,
    right: -8,
    backgroundColor: "#0F172A",
    borderRadius: 6,
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
  },
  nodeScoreText: {
    fontSize: 8,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  legendRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 6,
    marginTop: 14,
  },
  legendChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
  },
  legendDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  legendLabel: {
    fontSize: 10,
    fontWeight: "700",
    color: "#CBD5E1",
  },
  selectedPillarCard: {
    backgroundColor: "#111827",
    borderRadius: 16,
    padding: 16,
    borderLeftWidth: 4,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    gap: 12,
  },
  pillarHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  pillarNameBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  pillarIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  selectedPillarTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  pillarStatusTag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  pillarStatusText: {
    fontSize: 11,
    fontWeight: "800",
  },
  barTrack: {
    height: 8,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    borderRadius: 4,
    overflow: "hidden",
  },
  barFill: {
    height: "100%",
    borderRadius: 4,
  },
  tipBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "rgba(245, 158, 11, 0.08)",
    padding: 10,
    borderRadius: 10,
  },
  tipText: {
    flex: 1,
    fontSize: 12,
    color: "#FDE68A",
    lineHeight: 16,
  },
  breakdownListCard: {
    backgroundColor: "#111827",
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    gap: 8,
  },
  pillarRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
  },
  pillarRowActive: {
    backgroundColor: "rgba(255, 255, 255, 0.05)",
  },
  pillarRowLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  rowDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  rowName: {
    fontSize: 13,
    fontWeight: "600",
    color: "#E2E8F0",
  },
  pillarRowRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  rowScore: {
    fontSize: 13,
    fontWeight: "800",
    color: "#34D399",
  },
});

