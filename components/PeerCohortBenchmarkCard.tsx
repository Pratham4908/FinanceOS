import React, { useMemo } from "react";
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import * as Haptics from "expo-haptics";
import { Ionicons } from "@expo/vector-icons";
import { calculatePeerBenchmark, CohortProfile } from "../lib/peerCohort";

interface PeerCohortBenchmarkCardProps {
  income?: number;
  expenses?: number;
  liquidCash?: number;
  investmentValue?: number;
  totalDebt?: number;
}

export const PeerCohortBenchmarkCard: React.FC<PeerCohortBenchmarkCardProps> = ({
  income = 85000,
  expenses = 36000,
  liquidCash = 180000,
  investmentValue = 650000,
  totalDebt = 0,
}) => {
  const profile: CohortProfile = useMemo(
    () => ({
      monthlyIncome: income > 0 ? income : 85000,
      monthlyExpense: expenses > 0 ? expenses : 36000,
      liquidCash: liquidCash > 0 ? liquidCash : 180000,
      investmentValue: investmentValue > 0 ? investmentValue : 650000,
      totalDebt,
    }),
    [income, expenses, liquidCash, investmentValue, totalDebt]
  );

  const benchmark = useMemo(() => calculatePeerBenchmark(profile), [profile]);

  const triggerHaptic = () => {
    try {
      if (Platform.OS !== "web") {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
    } catch {}
  };

  return (
    <View style={styles.cardContainer}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.iconBox}>
            <Ionicons name="people" size={18} color="#8B5CF6" />
          </View>
          <View>
            <Text style={styles.title}>PEER COHORT BENCHMARK</Text>
            <Text style={styles.subtitle}>{benchmark.cohortName}</Text>
          </View>
        </View>

        <View style={styles.rankBadge}>
          <Ionicons name="ribbon" size={12} color="#A78BFA" />
          <Text style={styles.rankBadgeText}>{benchmark.rankBadge}</Text>
        </View>
      </View>

      {/* Percentile Hero Meter */}
      <View style={styles.heroMeter}>
        <View style={styles.heroMeterTop}>
          <Text style={styles.percentileNumber}>Top {100 - benchmark.overallPercentile}%</Text>
          <Text style={styles.percentileLabel}>FINANCIAL MASTERY TIER</Text>
        </View>

        <View style={styles.barTrack}>
          <View
            style={[
              styles.barFill,
              { width: `${benchmark.overallPercentile}%` },
            ]}
          />
          {/* Median Marker at 50% */}
          <View style={styles.medianMarker}>
            <View style={styles.medianLine} />
            <Text style={styles.medianMarkerText}>Peer Median</Text>
          </View>
        </View>

        <Text style={styles.heroSummaryText}>{benchmark.keyHighlight}</Text>
      </View>

      {/* Comparative Metrics Grid */}
      <View style={styles.metricsList}>
        {benchmark.metrics.map((m) => (
          <Pressable
            key={m.name}
            style={styles.metricRow}
            onPress={triggerHaptic}
          >
            <View style={styles.metricLeft}>
              <View
                style={[
                  styles.statusIndicator,
                  {
                    backgroundColor:
                      m.status === "ahead"
                        ? "#10B981"
                        : m.status === "average"
                        ? "#F59E0B"
                        : "#EF4444",
                  },
                ]}
              />
              <View>
                <Text style={styles.metricTitle}>{m.name}</Text>
                <Text style={styles.metricCohortCompare}>
                  Cohort Median: {m.name === "Emergency Runway" ? `${m.cohortMedian} mo` : m.name === "Savings Rate" ? `${m.cohortMedian}%` : `${m.cohortMedian}x`}
                </Text>
              </View>
            </View>

            <View style={styles.metricRight}>
              <Text style={styles.metricValue}>{m.userFormatted}</Text>
              <Text
                style={[
                  styles.metricStatusTag,
                  {
                    color:
                      m.status === "ahead"
                        ? "#10B981"
                        : m.status === "average"
                        ? "#F59E0B"
                        : "#EF4444",
                  },
                ]}
              >
                {m.status === "ahead"
                  ? "Ahead of 80%+"
                  : m.status === "average"
                  ? "On Par"
                  : "Needs Boost"}
              </Text>
            </View>
          </Pressable>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  cardContainer: {
    backgroundColor: "rgba(15, 23, 42, 0.75)",
    borderWidth: 1,
    borderColor: "rgba(139, 92, 246, 0.25)",
    borderRadius: 20,
    padding: 16,
    marginHorizontal: 16,
    marginVertical: 10,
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
    fontSize: 11,
    fontWeight: "800",
    color: "#F8FAFC",
    letterSpacing: 0.5,
  },
  subtitle: {
    fontSize: 11,
    color: "#94A3B8",
  },
  rankBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(139, 92, 246, 0.15)",
    borderColor: "rgba(139, 92, 246, 0.35)",
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  rankBadgeText: {
    color: "#A78BFA",
    fontSize: 10,
    fontWeight: "800",
  },
  heroMeter: {
    backgroundColor: "rgba(139, 92, 246, 0.08)",
    borderWidth: 1,
    borderColor: "rgba(139, 92, 246, 0.2)",
    borderRadius: 14,
    padding: 14,
    marginBottom: 14,
  },
  heroMeterTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
    marginBottom: 10,
  },
  percentileNumber: {
    fontSize: 22,
    fontWeight: "900",
    color: "#FFFFFF",
  },
  percentileLabel: {
    fontSize: 10,
    color: "#A78BFA",
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  barTrack: {
    height: 8,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    borderRadius: 4,
    position: "relative",
    marginBottom: 12,
  },
  barFill: {
    height: "100%",
    backgroundColor: "#8B5CF6",
    borderRadius: 4,
  },
  medianMarker: {
    position: "absolute",
    left: "50%",
    top: -4,
    alignItems: "center",
  },
  medianLine: {
    width: 2,
    height: 16,
    backgroundColor: "#F59E0B",
    borderRadius: 1,
  },
  medianMarkerText: {
    fontSize: 8,
    color: "#F59E0B",
    fontWeight: "700",
    marginTop: 2,
  },
  heroSummaryText: {
    fontSize: 11,
    color: "#E2E8F0",
    lineHeight: 16,
  },
  metricsList: {
    gap: 8,
  },
  metricRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "rgba(255, 255, 255, 0.03)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.06)",
    borderRadius: 12,
    padding: 10,
  },
  metricLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  statusIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  metricTitle: {
    fontSize: 12,
    fontWeight: "700",
    color: "#F8FAFC",
  },
  metricCohortCompare: {
    fontSize: 10,
    color: "#64748B",
  },
  metricRight: {
    alignItems: "flex-end",
  },
  metricValue: {
    fontSize: 13,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  metricStatusTag: {
    fontSize: 9,
    fontWeight: "700",
  },
});

