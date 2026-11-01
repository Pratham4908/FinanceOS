import React, { useMemo, useState } from "react";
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
  calculateSgbPortfolio,
  SAMPLE_SGB_TRANCHES,
  SgbTranche,
} from "../lib/sgbTracker";

interface SgbTrackerCardProps {
  tranches?: SgbTranche[];
}

export const SgbTrackerCard: React.FC<SgbTrackerCardProps> = ({
  tranches = SAMPLE_SGB_TRANCHES,
}) => {
  const [selectedTranche, setSelectedTranche] = useState<string | null>(null);

  const report = useMemo(
    () => calculateSgbPortfolio(tranches && tranches.length > 0 ? tranches : SAMPLE_SGB_TRANCHES),
    [tranches]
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
            <Ionicons name="ribbon" size={18} color="#EAB308" />
          </View>
          <View>
            <Text style={styles.title}>SOVEREIGN GOLD BONDS (SGB)</Text>
            <Text style={styles.subtitle}>RBI Guaranteed 2.5% Coupon + Tax-Free Maturity</Text>
          </View>
        </View>

        <View style={styles.badge}>
          <Ionicons name="shield-checkmark" size={11} color="#EAB308" />
          <Text style={styles.badgeText}>Tax-Free Sec 47</Text>
        </View>
      </View>

      {/* Hero Stats */}
      <View style={styles.heroBanner}>
        <View style={styles.heroRow}>
          <View>
            <Text style={styles.heroLabel}>TOTAL SOVEREIGN GOLD</Text>
            <Text style={styles.heroAmount}>{report.totalGrams} Grams</Text>
            <Text style={styles.heroSub}>
              Spot Value: ₹{report.spotValue.toLocaleString("en-IN")}
            </Text>
          </View>

          <View style={styles.interestBox}>
            <Text style={styles.interestLabel}>ANNUAL INTEREST</Text>
            <Text style={styles.interestAmount}>
              +₹{report.annualInterestEarned.toLocaleString("en-IN")}/yr
            </Text>
            <Text style={styles.interestDate}>Next: {report.nextCouponPayoutDate}</Text>
          </View>
        </View>
      </View>

      {/* Secondary Market Discount Highlight */}
      {report.secondaryDiscountPct > 0 && (
        <View style={styles.discountBanner}>
          <Ionicons name="pricetag" size={14} color="#10B981" />
          <Text style={styles.discountText}>
            Secondary Market Arbitrage: Buying traded SGBs saves ~{report.secondaryDiscountPct}% vs physical bullion!
          </Text>
        </View>
      )}

      {/* Tranche Items */}
      <View style={styles.trancheList}>
        {report.tranches.map((t) => {
          const isSelected = selectedTranche === t.id;
          return (
            <Pressable
              key={t.id}
              onPress={() => {
                triggerHaptic();
                setSelectedTranche(isSelected ? null : t.id);
              }}
              style={[styles.trancheRow, isSelected && styles.trancheRowSelected]}
            >
              <View style={styles.trancheLeft}>
                <View style={styles.trancheBullet} />
                <View>
                  <Text style={styles.trancheSymbol}>{t.symbol}</Text>
                  <Text style={styles.trancheSeries}>{t.seriesName} • {t.unitsHeld}g</Text>
                </View>
              </View>

              <View style={styles.trancheRight}>
                <Text style={styles.tranchePrice}>
                  ₹{(t.unitsHeld * t.marketPricePerGram).toLocaleString("en-IN")}
                </Text>
                <Text style={styles.trancheMaturity}>Matures {t.maturityDate}</Text>
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  cardContainer: {
    backgroundColor: "rgba(15, 23, 42, 0.75)",
    borderWidth: 1,
    borderColor: "rgba(234, 179, 8, 0.25)",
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
    backgroundColor: "rgba(234, 179, 8, 0.15)",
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
    backgroundColor: "rgba(234, 179, 8, 0.15)",
    borderColor: "rgba(234, 179, 8, 0.35)",
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  badgeText: {
    color: "#EAB308",
    fontSize: 10,
    fontWeight: "800",
  },
  heroBanner: {
    backgroundColor: "rgba(234, 179, 8, 0.08)",
    borderWidth: 1,
    borderColor: "rgba(234, 179, 8, 0.2)",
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
    color: "#EAB308",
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
  interestBox: {
    alignItems: "flex-end",
  },
  interestLabel: {
    fontSize: 9,
    color: "#10B981",
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  interestAmount: {
    fontSize: 16,
    fontWeight: "800",
    color: "#10B981",
    marginVertical: 2,
  },
  interestDate: {
    fontSize: 10,
    color: "#64748B",
  },
  discountBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "rgba(16, 185, 129, 0.08)",
    borderWidth: 1,
    borderColor: "rgba(16, 185, 129, 0.2)",
    borderRadius: 10,
    padding: 10,
    marginBottom: 12,
  },
  discountText: {
    fontSize: 11,
    color: "#A7F3D0",
    fontWeight: "600",
    flex: 1,
  },
  trancheList: {
    gap: 8,
  },
  trancheRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "rgba(255, 255, 255, 0.03)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.06)",
    borderRadius: 12,
    padding: 10,
  },
  trancheRowSelected: {
    borderColor: "#EAB308",
    backgroundColor: "rgba(234, 179, 8, 0.06)",
  },
  trancheLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  trancheBullet: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#EAB308",
  },
  trancheSymbol: {
    fontSize: 13,
    fontWeight: "700",
    color: "#F8FAFC",
  },
  trancheSeries: {
    fontSize: 10,
    color: "#94A3B8",
  },
  trancheRight: {
    alignItems: "flex-end",
  },
  tranchePrice: {
    fontSize: 13,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  trancheMaturity: {
    fontSize: 10,
    color: "#64748B",
  },
});

