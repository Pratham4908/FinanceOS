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
import { generateFdLadder } from "../lib/fdLaddering";

interface FdLadderingCardProps {
  initialAmount?: number;
}

export const FdLadderingCard: React.FC<FdLadderingCardProps> = ({
  initialAmount = 400000,
}) => {
  const [totalSum, setTotalSum] = useState<number>(initialAmount > 0 ? initialAmount : 400000);
  const [seniorCitizen, setSeniorCitizen] = useState<boolean>(false);

  const report = useMemo(
    () => generateFdLadder(totalSum, seniorCitizen),
    [totalSum, seniorCitizen]
  );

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
            <Ionicons name="layers" size={18} color="#0D9488" />
          </View>
          <View>
            <Text style={styles.title}>FIXED DEPOSIT (FD) LADDERING ENGINE</Text>
            <Text style={styles.subtitle}>Quarterly Compounding & Continuous Liquidity</Text>
          </View>
        </View>

        <Pressable
          style={[styles.badge, seniorCitizen && styles.badgeSenior]}
          onPress={() => {
            triggerHaptic();
            setSeniorCitizen(!seniorCitizen);
          }}
        >
          <Ionicons name="shield" size={11} color={seniorCitizen ? "#F59E0B" : "#0D9488"} />
          <Text style={[styles.badgeText, seniorCitizen && { color: "#F59E0B" }]}>
            {seniorCitizen ? "+0.5% Senior" : "General"}
          </Text>
        </Pressable>
      </View>

      {/* Hero Yield Banner */}
      <View style={styles.heroBanner}>
        <View style={styles.heroRow}>
          <View>
            <Text style={styles.heroLabel}>BLENDED APY YIELD</Text>
            <Text style={styles.heroAmount}>{report.blendedApyPct}% p.a.</Text>
            <Text style={styles.heroSub}>
              Total Interest: +₹{report.totalInterestEarned.toLocaleString("en-IN")}
            </Text>
          </View>

          <View style={styles.maturityCol}>
            <Text style={styles.maturityLabel}>NEXT MATURITY</Text>
            <Text style={styles.maturityAmount}>
              ₹{report.nextMaturityAmount.toLocaleString("en-IN")}
            </Text>
            <Text style={styles.maturityDate}>{report.nextMaturityDate}</Text>
          </View>
        </View>
      </View>

      {/* 4 Ladder Rungs */}
      <View style={styles.rungsList}>
        {report.rungs.map((r) => (
          <View key={r.id} style={styles.rungRow}>
            <View style={styles.rungLeft}>
              <View style={styles.rungNumberBadge}>
                <Text style={styles.rungNumberText}>{r.tenureMonths}M</Text>
              </View>
              <View>
                <Text style={styles.rungName}>{r.name}</Text>
                <Text style={styles.rungSub}>
                  ₹{r.principal.toLocaleString("en-IN")} • {r.annualInterestRatePct}%
                </Text>
              </View>
            </View>

            <View style={styles.rungRight}>
              <Text style={styles.rungMaturityVal}>
                ₹{r.maturityAmount.toLocaleString("en-IN")}
              </Text>
              <Text style={styles.rungInterestVal}>+₹{r.totalInterestEarned} interest</Text>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  cardContainer: {
    backgroundColor: "rgba(15, 23, 42, 0.75)",
    borderWidth: 1,
    borderColor: "rgba(13, 148, 136, 0.25)",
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
    backgroundColor: "rgba(13, 148, 136, 0.15)",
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
    backgroundColor: "rgba(13, 148, 136, 0.15)",
    borderColor: "rgba(13, 148, 136, 0.35)",
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  badgeSenior: {
    backgroundColor: "rgba(245, 158, 11, 0.15)",
    borderColor: "rgba(245, 158, 11, 0.35)",
  },
  badgeText: {
    color: "#0D9488",
    fontSize: 10,
    fontWeight: "800",
  },
  heroBanner: {
    backgroundColor: "rgba(13, 148, 136, 0.08)",
    borderWidth: 1,
    borderColor: "rgba(13, 148, 136, 0.2)",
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
    color: "#14B8A6",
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
    fontSize: 11,
    color: "#94A3B8",
  },
  maturityCol: {
    alignItems: "flex-end",
  },
  maturityLabel: {
    fontSize: 9,
    color: "#64748B",
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  maturityAmount: {
    fontSize: 16,
    fontWeight: "800",
    color: "#10B981",
    marginVertical: 2,
  },
  maturityDate: {
    fontSize: 10,
    color: "#64748B",
  },
  rungsList: {
    gap: 8,
  },
  rungRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "rgba(255, 255, 255, 0.03)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.06)",
    borderRadius: 12,
    padding: 10,
  },
  rungLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  rungNumberBadge: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: "rgba(13, 148, 136, 0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  rungNumberText: {
    fontSize: 11,
    fontWeight: "800",
    color: "#14B8A6",
  },
  rungName: {
    fontSize: 12,
    fontWeight: "700",
    color: "#F8FAFC",
  },
  rungSub: {
    fontSize: 10,
    color: "#94A3B8",
  },
  rungRight: {
    alignItems: "flex-end",
  },
  rungMaturityVal: {
    fontSize: 12,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  rungInterestVal: {
    fontSize: 10,
    color: "#10B981",
    fontWeight: "600",
  },
});

