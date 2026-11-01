import React, { useState } from "react";
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import * as Haptics from "expo-haptics";
import { Ionicons } from "@expo/vector-icons";
import {
  computeEmergencyRunwayReport,
  EmergencyRunwayReport,
  RunwayScenarioResult,
} from "../lib/emergencyRunway";

interface EmergencyRunwayCardProps {
  liquidCash?: number;
  essentialExpenses?: number;
}

export const EmergencyRunwayCard: React.FC<EmergencyRunwayCardProps> = ({
  liquidCash = 145000,
  essentialExpenses = 28000,
}) => {
  const report: EmergencyRunwayReport = computeEmergencyRunwayReport({
    liquidCash,
    essentialMonthlyExpenses: essentialExpenses,
  });

  const [selectedScenarioId, setSelectedScenarioId] = useState<string>("job_loss");
  const activeScenario =
    report.scenarios.find((s) => s.scenarioId === selectedScenarioId) ||
    report.scenarios[0];

  const handleSelectScenario = (id: string) => {
    try {
      if (Platform.OS !== "web") {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
    } catch {}
    setSelectedScenarioId(id);
  };

  const getStatusColor = (status: RunwayScenarioResult["status"]) => {
    switch (status) {
      case "Fortress":
        return "#10B981";
      case "Solid":
        return "#3B82F6";
      case "Vulnerable":
        return "#F59E0B";
      case "Critical":
      default:
        return "#F43F5E";
    }
  };

  return (
    <View style={styles.cardContainer}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.iconBox}>
            <Ionicons name="umbrella" size={18} color="#8B5CF6" />
          </View>
          <View>
            <Text style={styles.title}>EMERGENCY RUNWAY DEPTH METER</Text>
            <Text style={styles.subtitle}>Stress-Test Matrix & Survival Scenarios</Text>
          </View>
        </View>

        <View style={[styles.tierTag, { backgroundColor: report.tierColor + "22", borderColor: report.tierColor }]}>
          <Text style={[styles.tierText, { color: report.tierColor }]}>{report.tier.toUpperCase()}</Text>
        </View>
      </View>

      {/* Main Gauge Hero Panel */}
      <View style={styles.heroPanel}>
        <View style={styles.heroGaugeBox}>
          <Text style={[styles.heroMonths, { color: report.tierColor }]}>
            {report.baselineRunwayMonths}
          </Text>
          <Text style={styles.heroMonthsUnit}>MONTHS</Text>
        </View>

        <View style={styles.heroDetails}>
          <Text style={styles.heroTitle}>Baseline Liquidity Cushion</Text>
          <Text style={styles.heroMetrics}>
            Liquid: ₹{report.liquidCash.toLocaleString("en-IN")} • Burn: ₹{report.essentialMonthlyExpenses.toLocaleString("en-IN")}/mo
          </Text>
          <Text style={styles.heroHint}>
            {report.baselineRunwayMonths >= 6
              ? "Exceeds standard 6-month safety fortress threshold."
              : "Consider sweeping spare change to reach 6-month fortress."}
          </Text>
        </View>
      </View>

      {/* Stress-Test Scenario Tabs */}
      <View style={styles.scenariosSection}>
        <Text style={styles.sectionHeader}>CRISIS STRESS-TEST MATRIX</Text>
        <View style={styles.tabsRow}>
          {[
            { id: "job_loss", label: "Job Loss (Essentials)" },
            { id: "medical_emergency", label: "Medical (-₹1L)" },
            { id: "inflation_spike", label: "Inflation (+20%)" },
          ].map((tab) => {
            const isSelected = selectedScenarioId === tab.id;
            return (
              <Pressable
                key={tab.id}
                onPress={() => handleSelectScenario(tab.id)}
                style={[
                  styles.tabChip,
                  isSelected && styles.tabChipActive,
                ]}
              >
                <Text
                  style={[
                    styles.tabChipText,
                    isSelected && styles.tabChipTextActive,
                  ]}
                >
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Selected Scenario Card */}
        <View style={[styles.scenarioCard, { borderLeftColor: getStatusColor(activeScenario.status) }]}>
          <View style={styles.scenarioTopRow}>
            <Text style={styles.scenarioName}>{activeScenario.name}</Text>
            <View
              style={[
                styles.scenarioStatusTag,
                { backgroundColor: getStatusColor(activeScenario.status) + "22" },
              ]}
            >
              <Text
                style={[
                  styles.scenarioStatusText,
                  { color: getStatusColor(activeScenario.status) },
                ]}
              >
                {activeScenario.runwayMonths} Mos • {activeScenario.status}
              </Text>
            </View>
          </View>

          <Text style={styles.scenarioDesc}>{activeScenario.description}</Text>

          <View style={styles.scenarioMetricsRow}>
            <View style={styles.metricItem}>
              <Text style={styles.metricLabel}>SIMULATED LIQUID CASH</Text>
              <Text style={styles.metricValue}>
                ₹{activeScenario.simulatedCash.toLocaleString("en-IN")}
              </Text>
            </View>
            <View style={styles.metricItem}>
              <Text style={styles.metricLabel}>MONTHLY OUTFLOW</Text>
              <Text style={styles.metricValue}>
                ₹{activeScenario.simulatedMonthlyBurn.toLocaleString("en-IN")}/mo
              </Text>
            </View>
          </View>

          <View style={styles.impactBox}>
            <Ionicons name="shield-checkmark" size={13} color="#A78BFA" />
            <Text style={styles.impactText}>{activeScenario.impactSummary}</Text>
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  cardContainer: {
    backgroundColor: "#111827",
    borderRadius: 22,
    padding: 16,
    marginHorizontal: 16,
    marginTop: 14,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    gap: 12,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "rgba(139, 92, 246, 0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 12,
    fontWeight: "900",
    color: "#FFFFFF",
    letterSpacing: 0.6,
  },
  subtitle: {
    fontSize: 11,
    color: "#94A3B8",
    marginTop: 2,
  },
  tierTag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
  },
  tierText: {
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 0.5,
  },
  heroPanel: {
    flexDirection: "row",
    backgroundColor: "#0D131F",
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.06)",
    alignItems: "center",
    gap: 14,
  },
  heroGaugeBox: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: "rgba(255, 255, 255, 0.04)",
    borderWidth: 2,
    borderColor: "rgba(255, 255, 255, 0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  heroMonths: {
    fontSize: 22,
    fontWeight: "900",
    lineHeight: 24,
  },
  heroMonthsUnit: {
    fontSize: 8,
    fontWeight: "800",
    color: "#94A3B8",
  },
  heroDetails: {
    flex: 1,
  },
  heroTitle: {
    fontSize: 13,
    fontWeight: "800",
    color: "#F8FAFC",
  },
  heroMetrics: {
    fontSize: 11,
    color: "#94A3B8",
    marginTop: 2,
  },
  heroHint: {
    fontSize: 10,
    color: "#64748B",
    marginTop: 4,
    lineHeight: 14,
  },
  scenariosSection: {
    gap: 8,
  },
  sectionHeader: {
    fontSize: 10,
    fontWeight: "800",
    color: "#64748B",
    letterSpacing: 0.5,
  },
  tabsRow: {
    flexDirection: "row",
    gap: 6,
  },
  tabChip: {
    flex: 1,
    paddingVertical: 6,
    paddingHorizontal: 4,
    borderRadius: 8,
    backgroundColor: "rgba(255, 255, 255, 0.04)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    alignItems: "center",
    justifyContent: "center",
  },
  tabChipActive: {
    borderColor: "#8B5CF6",
    backgroundColor: "rgba(139, 92, 246, 0.15)",
  },
  tabChipText: {
    fontSize: 9,
    fontWeight: "700",
    color: "#94A3B8",
    textAlign: "center",
  },
  tabChipTextActive: {
    color: "#C4B5FD",
    fontWeight: "800",
  },
  scenarioCard: {
    backgroundColor: "#0D131F",
    borderRadius: 14,
    padding: 12,
    borderLeftWidth: 4,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.06)",
    gap: 8,
    marginTop: 4,
  },
  scenarioTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  scenarioName: {
    fontSize: 12,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  scenarioStatusTag: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  scenarioStatusText: {
    fontSize: 9,
    fontWeight: "800",
  },
  scenarioDesc: {
    fontSize: 11,
    color: "#94A3B8",
    lineHeight: 15,
  },
  scenarioMetricsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    backgroundColor: "rgba(255, 255, 255, 0.03)",
    padding: 8,
    borderRadius: 8,
  },
  metricItem: {
    gap: 2,
  },
  metricLabel: {
    fontSize: 8,
    fontWeight: "800",
    color: "#64748B",
  },
  metricValue: {
    fontSize: 11,
    fontWeight: "800",
    color: "#E2E8F0",
  },
  impactBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  impactText: {
    fontSize: 10,
    color: "#C4B5FD",
    fontWeight: "600",
  },
});

