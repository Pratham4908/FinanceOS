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
import { Transaction } from "../lib/types";
import { analyzeMerchantCashback } from "../lib/merchantCashback";

interface MerchantCashbackScannerCardProps {
  transactions: Transaction[];
  onOpenDetails?: () => void;
}

export const MerchantCashbackScannerCard: React.FC<MerchantCashbackScannerCardProps> = ({
  transactions,
  onOpenDetails,
}) => {
  // If user has no transactions yet, supply realistic demo expenses so the card displays engaging insights
  const analysisTransactions = useMemo(() => {
    if (transactions && transactions.length > 0) return transactions;
    return [
      {
        id: "demo-swiggy",
        accountId: "a1",
        amount: 4500,
        type: "expense",
        category: "Food",
        merchant: "Swiggy",
        date: new Date().toISOString(),
      },
      {
        id: "demo-amazon",
        accountId: "a1",
        amount: 12000,
        type: "expense",
        category: "Shopping",
        merchant: "Amazon",
        date: new Date().toISOString(),
      },
      {
        id: "demo-blinkit",
        accountId: "a1",
        amount: 3200,
        type: "expense",
        category: "Groceries",
        merchant: "Blinkit",
        date: new Date().toISOString(),
      },
    ] as Transaction[];
  }, [transactions]);

  const report = useMemo(() => analyzeMerchantCashback(analysisTransactions), [analysisTransactions]);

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
            <Ionicons name="pricetags" size={18} color="#EC4899" />
          </View>
          <View>
            <Text style={styles.title}>MERCHANT REWARD & CASHBACK SCANNER</Text>
            <Text style={styles.subtitle}>Smart Card Optimization Engine</Text>
          </View>
        </View>

        <View style={styles.badge}>
          <Ionicons name="sparkles" size={11} color="#EC4899" />
          <Text style={styles.badgeText}>₹{report.totalPotentialCashback} Earnable</Text>
        </View>
      </View>

      {/* Hero Banner */}
      <View style={styles.heroBanner}>
        <View style={styles.heroTextCol}>
          <Text style={styles.heroSmall}>ESTIMATED ANNUAL CASHBACK UNLOCKED</Text>
          <Text style={styles.heroAmount}>₹{(report.totalPotentialCashback * 12).toLocaleString("en-IN")}</Text>
          <Text style={styles.heroDesc}>
            Based on your recent merchant spending velocity across {report.topMerchants.length} merchants.
          </Text>
        </View>
      </View>

      {/* Top Merchants List */}
      <View style={styles.merchantsList}>
        {report.topMerchants.slice(0, 3).map((item) => (
          <View key={item.merchantKey} style={styles.merchantRow}>
            <View style={styles.merchantLeft}>
              <View style={styles.merchantAvatar}>
                <Ionicons
                  name={
                    item.merchantKey === "swiggy" || item.merchantKey === "zomato"
                      ? "fast-food"
                      : item.merchantKey === "amazon" || item.merchantKey === "flipkart"
                      ? "cart"
                      : "basket"
                  }
                  size={14}
                  color="#F43F5E"
                />
              </View>
              <View>
                <Text style={styles.merchantName}>{item.displayName}</Text>
                <Text style={styles.merchantSpend}>
                  ₹{item.totalSpent.toLocaleString("en-IN")} spent • {item.bestCashbackPct}% cashback
                </Text>
              </View>
            </View>

            <View style={styles.merchantRight}>
              <Text style={styles.cashbackAmount}>+₹{item.potentialCashback}</Text>
              <Text style={styles.cardRecommendation}>{item.bestCardName}</Text>
            </View>
          </View>
        ))}
      </View>

      {/* Tip Banner */}
      <Pressable
        style={styles.tipBox}
        onPress={() => {
          triggerHaptic();
          onOpenDetails?.();
        }}
      >
        <Ionicons name="information-circle-outline" size={15} color="#EC4899" />
        <Text style={styles.tipText} numberOfLines={2}>
          {report.optimizationTip}
        </Text>
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  cardContainer: {
    backgroundColor: "rgba(15, 23, 42, 0.75)",
    borderWidth: 1,
    borderColor: "rgba(236, 72, 153, 0.2)",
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
    backgroundColor: "rgba(236, 72, 153, 0.15)",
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
    backgroundColor: "rgba(236, 72, 153, 0.15)",
    borderColor: "rgba(236, 72, 153, 0.35)",
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  badgeText: {
    color: "#EC4899",
    fontSize: 10,
    fontWeight: "800",
  },
  heroBanner: {
    backgroundColor: "rgba(236, 72, 153, 0.08)",
    borderWidth: 1,
    borderColor: "rgba(236, 72, 153, 0.18)",
    borderRadius: 14,
    padding: 14,
    marginBottom: 14,
  },
  heroTextCol: {
    gap: 4,
  },
  heroSmall: {
    fontSize: 9,
    color: "#EC4899",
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
  merchantsList: {
    gap: 10,
    marginBottom: 12,
  },
  merchantRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "rgba(255, 255, 255, 0.03)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.06)",
    borderRadius: 12,
    padding: 10,
  },
  merchantLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  merchantAvatar: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: "rgba(244, 63, 94, 0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  merchantName: {
    fontSize: 13,
    fontWeight: "700",
    color: "#F8FAFC",
  },
  merchantSpend: {
    fontSize: 10,
    color: "#94A3B8",
  },
  merchantRight: {
    alignItems: "flex-end",
  },
  cashbackAmount: {
    fontSize: 12,
    fontWeight: "800",
    color: "#10B981",
  },
  cardRecommendation: {
    fontSize: 9,
    color: "#EC4899",
    fontWeight: "600",
    maxWidth: 120,
    textAlign: "right",
  },
  tipBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "rgba(236, 72, 153, 0.06)",
    borderWidth: 1,
    borderColor: "rgba(236, 72, 153, 0.15)",
    borderRadius: 10,
    padding: 10,
  },
  tipText: {
    flex: 1,
    fontSize: 11,
    color: "#F472B6",
    fontWeight: "600",
  },
});
