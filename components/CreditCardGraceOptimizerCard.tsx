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
  DEFAULT_CREDIT_CARDS,
  evaluateBestCardToSwipe,
} from "../lib/creditCardOptimizer";

export const CreditCardGraceOptimizerCard: React.FC = () => {
  const [cards] = useState(DEFAULT_CREDIT_CARDS);
  const evaluation = evaluateBestCardToSwipe(cards);
  const best = evaluation.bestCard;

  const handleCardPress = () => {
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
            <Ionicons name="card" size={18} color="#0284C7" />
          </View>
          <View>
            <Text style={styles.title}>BILLING CYCLE & GRACE PERIOD OPTIMIZER</Text>
            <Text style={styles.subtitle}>Which Credit Card to Swipe Today?</Text>
          </View>
        </View>

        <View style={styles.runwayBadge}>
          <Ionicons name="flash" size={12} color="#0284C7" />
          <Text style={styles.runwayBadgeText}>{best.interestFreeDaysRemaining}d Free</Text>
        </View>
      </View>

      {/* Best Pick Champion Banner */}
      <View style={[styles.championBanner, { borderLeftColor: best.card.accentColor }]}>
        <View style={styles.championHeader}>
          <View style={styles.championTag}>
            <Text style={styles.championTagText}>BEST CARD TO SWIPE TODAY</Text>
          </View>
          <Text style={styles.dueOnText}>Due on {best.dueDateStr}</Text>
        </View>

        <View style={styles.championMiddle}>
          <View>
            <Text style={styles.cardTitle}>{best.card.cardName}</Text>
            <Text style={styles.cardBank}>{best.card.bank} •••• {best.card.last4}</Text>
          </View>
          <View style={styles.bigDaysBox}>
            <Text style={[styles.bigDaysNum, { color: best.card.accentColor }]}>
              {best.interestFreeDaysRemaining}
            </Text>
            <Text style={styles.bigDaysLabel}>DAYS RUNWAY</Text>
          </View>
        </View>

        <Text style={styles.adviceText}>{evaluation.advice}</Text>
      </View>

      {/* All Cards Runway Comparison */}
      <View style={styles.cardsList}>
        <Text style={styles.sectionHeader}>ALL CREDIT CARDS GRACE RUNWAY</Text>
        {evaluation.evaluations.map((item) => {
          const utilPct = Math.round((item.card.currentBalance / item.card.creditLimit) * 100);

          return (
            <Pressable
              key={item.card.id}
              onPress={handleCardPress}
              style={[
                styles.cardRow,
                item.isBestPickToday && styles.cardRowBest,
              ]}
            >
              <View style={styles.rowLeft}>
                <View style={[styles.cardDot, { backgroundColor: item.card.accentColor }]} />
                <View>
                  <Text style={styles.rowCardName}>{item.card.cardName}</Text>
                  <Text style={styles.rowCycleText}>
                    Bill Date: Day {item.card.statementDay} • Util: {utilPct}%
                  </Text>
                </View>
              </View>

              <View style={styles.rowRight}>
                <View
                  style={[
                    styles.daysChip,
                    item.isBestPickToday && { backgroundColor: item.card.accentColor + "22", borderColor: item.card.accentColor },
                  ]}
                >
                  <Text
                    style={[
                      styles.daysChipText,
                      item.isBestPickToday && { color: item.card.accentColor, fontWeight: "900" },
                    ]}
                  >
                    {item.interestFreeDaysRemaining} Days
                  </Text>
                </View>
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
    backgroundColor: "rgba(2, 132, 199, 0.15)",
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
  runwayBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(2, 132, 199, 0.15)",
    borderWidth: 1,
    borderColor: "rgba(2, 132, 199, 0.3)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
  },
  runwayBadgeText: {
    fontSize: 10,
    fontWeight: "800",
    color: "#38BDF8",
  },
  championBanner: {
    backgroundColor: "#0D131F",
    borderRadius: 16,
    padding: 14,
    borderLeftWidth: 4,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.06)",
    gap: 10,
  },
  championHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  championTag: {
    backgroundColor: "rgba(2, 132, 199, 0.2)",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  championTagText: {
    fontSize: 9,
    fontWeight: "900",
    color: "#38BDF8",
    letterSpacing: 0.4,
  },
  dueOnText: {
    fontSize: 10,
    color: "#94A3B8",
    fontWeight: "600",
  },
  championMiddle: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "900",
    color: "#FFFFFF",
  },
  cardBank: {
    fontSize: 11,
    color: "#94A3B8",
    marginTop: 2,
  },
  bigDaysBox: {
    alignItems: "center",
  },
  bigDaysNum: {
    fontSize: 26,
    fontWeight: "900",
    lineHeight: 28,
  },
  bigDaysLabel: {
    fontSize: 8,
    fontWeight: "800",
    color: "#94A3B8",
  },
  adviceText: {
    fontSize: 11,
    color: "#CBD5E1",
    lineHeight: 15,
  },
  cardsList: {
    gap: 8,
  },
  sectionHeader: {
    fontSize: 10,
    fontWeight: "800",
    color: "#64748B",
    letterSpacing: 0.5,
  },
  cardRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#0D131F",
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.05)",
  },
  cardRowBest: {
    borderColor: "rgba(2, 132, 199, 0.3)",
  },
  rowLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  cardDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  rowCardName: {
    fontSize: 12,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  rowCycleText: {
    fontSize: 10,
    color: "#64748B",
    marginTop: 2,
  },
  rowRight: {
    flexDirection: "row",
    alignItems: "center",
  },
  daysChip: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: "rgba(255, 255, 255, 0.04)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
  },
  daysChipText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#94A3B8",
  },
});

