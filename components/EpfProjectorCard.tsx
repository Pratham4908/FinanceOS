import React, { useMemo, useState } from "react";
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import * as Haptics from "expo-haptics";
import { Ionicons } from "@expo/vector-icons";
import {
  calculateEpfProjection,
  CURRENT_EPF_RATE_PCT,
} from "../lib/epfProjector";

interface EpfProjectorCardProps {
  initialBasicSalary?: number;
}

export const EpfProjectorCard: React.FC<EpfProjectorCardProps> = ({
  initialBasicSalary = 45000,
}) => {
  const [currentAge, setCurrentAge] = useState<number>(26);
  const [currentCorpus, setCurrentCorpus] = useState<number>(250000);
  const [basicSalary, setBasicSalary] = useState<number>(initialBasicSalary);

  const report = useMemo(
    () =>
      calculateEpfProjection({
        currentAge,
        currentEpfCorpus: currentCorpus,
        basicSalaryMonthly: basicSalary,
        annualSalaryHikePct: 8,
        retirementAge: 58,
        annualEpfInterestPct: CURRENT_EPF_RATE_PCT,
      }),
    [currentAge, currentCorpus, basicSalary]
  );

  const triggerHaptic = () => {
    try {
      if (Platform.OS !== "web") {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
    } catch {}
  };

  const formatCr = (amount: number) => {
    if (amount >= 10000000) {
      return `₹${(amount / 10000000).toFixed(2)} Cr`;
    }
    return `₹${(amount / 100000).toFixed(1)} L`;
  };

  return (
    <View style={styles.cardContainer}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.iconBox}>
            <Ionicons name="business" size={18} color="#3B82F6" />
          </View>
          <View>
            <Text style={styles.title}>EPF PASSBOOK & RETIREMENT CORPUS</Text>
            <Text style={styles.subtitle}>EPFO {CURRENT_EPF_RATE_PCT}% Compound Growth</Text>
          </View>
        </View>

        <View style={styles.badge}>
          <Ionicons name="sparkles" size={11} color="#3B82F6" />
          <Text style={styles.badgeText}>{CURRENT_EPF_RATE_PCT}% p.a.</Text>
        </View>
      </View>

      {/* Hero Corpus Banner */}
      <View style={styles.heroBanner}>
        <View style={styles.heroTextCol}>
          <Text style={styles.heroSmall}>PROJECTED EPF WEALTH AT AGE 58</Text>
          <Text style={styles.heroAmount}>{formatCr(report.finalCorpusAtRetirement)}</Text>
          <Text style={styles.heroDesc}>
            Compounding over {report.retirementAge - currentAge} years. Total interest earned will exceed contributions by {report.interestToContributionRatio}x!
          </Text>
        </View>
      </View>

      {/* Breakdown Triplet */}
      <View style={styles.breakdownRow}>
        <View style={styles.breakdownCard}>
          <Text style={styles.breakdownLabel}>Employee (12%)</Text>
          <Text style={styles.breakdownVal}>{formatCr(report.totalEmployeeContributed)}</Text>
        </View>

        <View style={styles.breakdownCard}>
          <Text style={styles.breakdownLabel}>Employer (3.67%)</Text>
          <Text style={styles.breakdownVal}>{formatCr(report.totalEmployerContributed)}</Text>
        </View>

        <View style={[styles.breakdownCard, { borderColor: "rgba(16, 185, 129, 0.3)" }]}>
          <Text style={[styles.breakdownLabel, { color: "#10B981" }]}>Interest Earned</Text>
          <Text style={[styles.breakdownVal, { color: "#10B981" }]}>
            {formatCr(report.totalInterestEarned)}
          </Text>
        </View>
      </View>

      {/* Interactive Controls */}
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
          <Text style={styles.inputLabel}>EPF Balance (₹)</Text>
          <TextInput
            style={styles.textInput}
            keyboardType="numeric"
            value={String(currentCorpus)}
            onChangeText={(v) => setCurrentCorpus(Number(v.replace(/[^0-9]/g, "")) || 0)}
          />
        </View>

        <View style={styles.inputCol}>
          <Text style={styles.inputLabel}>Basic (₹/mo)</Text>
          <TextInput
            style={styles.textInput}
            keyboardType="numeric"
            value={String(basicSalary)}
            onChangeText={(v) => setBasicSalary(Number(v.replace(/[^0-9]/g, "")) || 0)}
          />
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  cardContainer: {
    backgroundColor: "rgba(15, 23, 42, 0.75)",
    borderWidth: 1,
    borderColor: "rgba(59, 130, 246, 0.25)",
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
    backgroundColor: "rgba(59, 130, 246, 0.15)",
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
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(59, 130, 246, 0.15)",
    borderColor: "rgba(59, 130, 246, 0.35)",
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  badgeText: {
    color: "#60A5FA",
    fontSize: 10,
    fontWeight: "800",
  },
  heroBanner: {
    backgroundColor: "rgba(59, 130, 246, 0.08)",
    borderWidth: 1,
    borderColor: "rgba(59, 130, 246, 0.2)",
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
  },
  heroTextCol: {
    gap: 4,
  },
  heroSmall: {
    fontSize: 9,
    color: "#60A5FA",
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  heroAmount: {
    fontSize: 24,
    fontWeight: "900",
    color: "#FFFFFF",
  },
  heroDesc: {
    fontSize: 11,
    color: "#94A3B8",
    lineHeight: 16,
  },
  breakdownRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 12,
  },
  breakdownCard: {
    flex: 1,
    backgroundColor: "rgba(255, 255, 255, 0.03)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.06)",
    borderRadius: 10,
    padding: 8,
    alignItems: "center",
  },
  breakdownLabel: {
    fontSize: 9,
    color: "#94A3B8",
    marginBottom: 4,
    fontWeight: "600",
  },
  breakdownVal: {
    fontSize: 12,
    fontWeight: "800",
    color: "#F8FAFC",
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

