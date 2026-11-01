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
import { calculateHumanLifeValue } from "../lib/insuranceHlv";

interface InsuranceHlvCardProps {
  income?: number;
  totalDebt?: number;
  liquidAssets?: number;
}

export const InsuranceHlvCard: React.FC<InsuranceHlvCardProps> = ({
  income = 1200000,
  totalDebt = 2500000,
  liquidAssets = 600000,
}) => {
  const [annualIncome, setAnnualIncome] = useState<number>(income > 0 ? income : 1200000);
  const [debts, setDebts] = useState<number>(totalDebt > 0 ? totalDebt : 2500000);
  const [existingCover, setExistingCover] = useState<number>(5000000);

  const report = useMemo(
    () =>
      calculateHumanLifeValue({
        currentAge: 27,
        annualIncome,
        totalOutstandingLiabilities: debts,
        currentLiquidAssets: liquidAssets,
        existingLifeCover: existingCover,
      }),
    [annualIncome, debts, liquidAssets, existingCover]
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
            <Ionicons name="shield" size={18} color="#06B6D4" />
          </View>
          <View>
            <Text style={styles.title}>HUMAN LIFE VALUE (HLV) SENTINEL</Text>
            <Text style={styles.subtitle}>Actuarial Term Insurance Gap Analyzer</Text>
          </View>
        </View>

        <View style={[styles.badge, report.isAdequatelyCovered ? styles.badgeSafe : styles.badgeGap]}>
          <Ionicons
            name={report.isAdequatelyCovered ? "checkmark-circle" : "warning"}
            size={11}
            color={report.isAdequatelyCovered ? "#10B981" : "#EF4444"}
          />
          <Text style={[styles.badgeText, report.isAdequatelyCovered ? { color: "#10B981" } : { color: "#EF4444" }]}>
            {report.isAdequatelyCovered ? "Protected" : "Coverage Gap"}
          </Text>
        </View>
      </View>

      {/* Hero Required Cover Banner */}
      <View style={styles.heroBanner}>
        <View style={styles.heroRow}>
          <View>
            <Text style={styles.heroLabel}>REQUIRED FAMILY LIFE COVER</Text>
            <Text style={styles.heroAmount}>{formatCr(report.grossCoverageRequired)}</Text>
            <Text style={styles.heroSub}>
              Income replacement for {report.yearsToRetirement} years + debts
            </Text>
          </View>

          <View style={styles.gapCol}>
            <Text style={styles.gapLabel}>UNPROTECTED GAP</Text>
            <Text style={[styles.gapAmount, { color: report.insuranceGap > 0 ? "#EF4444" : "#10B981" }]}>
              {report.insuranceGap > 0 ? formatCr(report.insuranceGap) : "₹0"}
            </Text>
            <Text style={styles.gapSub}>
              {report.insuranceGap > 0 ? `~₹${report.estimatedAnnualTermPremium}/yr pure term` : "Zero Gap"}
            </Text>
          </View>
        </View>
      </View>

      {/* Protection Advice */}
      <Pressable style={styles.adviceCard} onPress={triggerHaptic}>
        <Ionicons name="information-circle-outline" size={16} color="#06B6D4" />
        <Text style={styles.adviceText}>{report.protectionAdvice}</Text>
      </Pressable>

      {/* Interactive Controls */}
      <View style={styles.inputRow}>
        <View style={styles.inputCol}>
          <Text style={styles.inputLabel}>Annual Income (₹)</Text>
          <TextInput
            style={styles.textInput}
            keyboardType="numeric"
            value={String(annualIncome)}
            onChangeText={(v) => setAnnualIncome(Number(v.replace(/[^0-9]/g, "")) || 0)}
          />
        </View>

        <View style={styles.inputCol}>
          <Text style={styles.inputLabel}>Existing Cover (₹)</Text>
          <TextInput
            style={styles.textInput}
            keyboardType="numeric"
            value={String(existingCover)}
            onChangeText={(v) => setExistingCover(Number(v.replace(/[^0-9]/g, "")) || 0)}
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
    borderColor: "rgba(6, 182, 212, 0.25)",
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
    backgroundColor: "rgba(6, 182, 212, 0.15)",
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
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  badgeSafe: {
    backgroundColor: "rgba(16, 185, 129, 0.15)",
    borderColor: "rgba(16, 185, 129, 0.35)",
  },
  badgeGap: {
    backgroundColor: "rgba(239, 68, 68, 0.15)",
    borderColor: "rgba(239, 68, 68, 0.35)",
  },
  badgeText: {
    fontSize: 10,
    fontWeight: "800",
  },
  heroBanner: {
    backgroundColor: "rgba(6, 182, 212, 0.08)",
    borderWidth: 1,
    borderColor: "rgba(6, 182, 212, 0.2)",
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
  },
  heroRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  heroLabel: {
    fontSize: 9,
    color: "#06B6D4",
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  heroAmount: {
    fontSize: 22,
    fontWeight: "900",
    color: "#FFFFFF",
    marginVertical: 2,
  },
  heroSub: {
    fontSize: 10,
    color: "#94A3B8",
    maxWidth: 160,
  },
  gapCol: {
    alignItems: "flex-end",
  },
  gapLabel: {
    fontSize: 9,
    color: "#94A3B8",
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  gapAmount: {
    fontSize: 18,
    fontWeight: "900",
    marginVertical: 2,
  },
  gapSub: {
    fontSize: 10,
    color: "#64748B",
  },
  adviceCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "rgba(6, 182, 212, 0.06)",
    borderWidth: 1,
    borderColor: "rgba(6, 182, 212, 0.15)",
    borderRadius: 10,
    padding: 10,
    marginBottom: 12,
  },
  adviceText: {
    fontSize: 11,
    color: "#A5F3FC",
    fontWeight: "600",
    flex: 1,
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

