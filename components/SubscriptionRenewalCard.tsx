import React, { useState } from "react";
import {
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
  computeSubscriptionSummary,
  DEFAULT_SUBSCRIPTIONS,
  getDaysUntilRenewal,
  SubscriptionItem,
  toggleFlagCancelSubscription,
} from "../lib/subscriptionTracker";

export const SubscriptionRenewalCard: React.FC = () => {
  const [subscriptions, setSubscriptions] = useState<SubscriptionItem[]>(DEFAULT_SUBSCRIPTIONS);
  const [filterMode, setFilterMode] = useState<"all" | "upcoming">("all");

  const summary = computeSubscriptionSummary(subscriptions);

  const handleToggleCancel = (id: string) => {
    try {
      if (Platform.OS !== "web") {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      }
    } catch {}
    setSubscriptions((prev) => toggleFlagCancelSubscription(prev, id));
  };

  const displayedSubs =
    filterMode === "upcoming"
      ? summary.upcomingRenewals7Days
      : subscriptions;

  return (
    <View style={styles.cardContainer}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.iconBox}>
            <Ionicons name="calendar-outline" size={18} color="#F59E0B" />
          </View>
          <View>
            <Text style={styles.title}>SUBSCRIPTION & AUTO-DEBIT SENTINEL</Text>
            <Text style={styles.subtitle}>Renewal Countdowns & Silent Drain Defense</Text>
          </View>
        </View>

        <View style={styles.totalPill}>
          <Text style={styles.totalAmount}>
            ₹{summary.totalMonthlyCommitment.toLocaleString("en-IN")}
            <Text style={styles.perMoUnit}>/mo</Text>
          </Text>
        </View>
      </View>

      {/* Filter Tabs */}
      <View style={styles.tabsRow}>
        <Pressable
          onPress={() => setFilterMode("all")}
          style={[styles.tabBtn, filterMode === "all" && styles.tabBtnActive]}
        >
          <Text style={[styles.tabText, filterMode === "all" && styles.tabTextActive]}>
            All Subscriptions ({subscriptions.length})
          </Text>
        </Pressable>

        <Pressable
          onPress={() => setFilterMode("upcoming")}
          style={[styles.tabBtn, filterMode === "upcoming" && styles.tabBtnActive]}
        >
          <Text style={[styles.tabText, filterMode === "upcoming" && styles.tabTextActive]}>
            Due in 7 Days ({summary.upcomingRenewals7Days.length})
          </Text>
        </Pressable>
      </View>

      {/* Subscriptions List */}
      <View style={styles.subsList}>
        {displayedSubs.map((sub) => {
          const daysLeft = getDaysUntilRenewal(sub.renewalDayOfMonth);
          const isFlagged = sub.status === "flagged_cancel";

          return (
            <View
              key={sub.id}
              style={[
                styles.subItem,
                isFlagged && styles.subItemFlagged,
              ]}
            >
              <View style={styles.subLeft}>
                <View style={[styles.subIconBox, { backgroundColor: sub.accentColor + "22" }]}>
                  <Ionicons name={sub.icon as any} size={16} color={sub.accentColor} />
                </View>
                <View style={styles.subMeta}>
                  <Text style={[styles.subName, isFlagged && styles.subNameStrikethrough]}>
                    {sub.name}
                  </Text>
                  <Text style={styles.subCost}>
                    ₹{sub.cost}/{sub.billingCycle === "monthly" ? "mo" : "yr"} • Day {sub.renewalDayOfMonth}
                  </Text>
                </View>
              </View>

              <View style={styles.subRight}>
                <View
                  style={[
                    styles.daysBadge,
                    daysLeft <= 5 && styles.daysBadgeUrgent,
                  ]}
                >
                  <Ionicons
                    name="time-outline"
                    size={11}
                    color={daysLeft <= 5 ? "#F43F5E" : "#94A3B8"}
                  />
                  <Text
                    style={[
                      styles.daysText,
                      daysLeft <= 5 && { color: "#F43F5E", fontWeight: "900" },
                    ]}
                  >
                    {daysLeft === 0 ? "Today" : `${daysLeft}d left`}
                  </Text>
                </View>

                <Pressable
                  onPress={() => handleToggleCancel(sub.id)}
                  style={[
                    styles.cancelBtn,
                    isFlagged && styles.cancelBtnFlagged,
                  ]}
                >
                  <Text
                    style={[
                      styles.cancelBtnText,
                      isFlagged && { color: "#10B981" },
                    ]}
                  >
                    {isFlagged ? "Keep" : "Cancel"}
                  </Text>
                </Pressable>
              </View>
            </View>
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
    backgroundColor: "rgba(245, 158, 11, 0.15)",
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
  totalPill: {
    backgroundColor: "rgba(245, 158, 11, 0.15)",
    borderWidth: 1,
    borderColor: "rgba(245, 158, 11, 0.3)",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  totalAmount: {
    fontSize: 12,
    fontWeight: "900",
    color: "#F59E0B",
  },
  perMoUnit: {
    fontSize: 9,
    color: "#CBD5E1",
  },
  tabsRow: {
    flexDirection: "row",
    gap: 8,
  },
  tabBtn: {
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 8,
    backgroundColor: "rgba(255, 255, 255, 0.04)",
  },
  tabBtnActive: {
    backgroundColor: "rgba(245, 158, 11, 0.15)",
  },
  tabText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#94A3B8",
  },
  tabTextActive: {
    color: "#F59E0B",
  },
  subsList: {
    gap: 8,
  },
  subItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#0D131F",
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.05)",
  },
  subItemFlagged: {
    opacity: 0.6,
    borderColor: "rgba(244, 63, 94, 0.3)",
  },
  subLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
  },
  subIconBox: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  subMeta: {
    flex: 1,
  },
  subName: {
    fontSize: 12,
    fontWeight: "700",
    color: "#F8FAFC",
  },
  subNameStrikethrough: {
    textDecorationLine: "line-through",
    color: "#64748B",
  },
  subCost: {
    fontSize: 10,
    color: "#94A3B8",
    marginTop: 2,
  },
  subRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  daysBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  daysBadgeUrgent: {
    backgroundColor: "rgba(244, 63, 94, 0.15)",
  },
  daysText: {
    fontSize: 9,
    fontWeight: "700",
    color: "#94A3B8",
  },
  cancelBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: "rgba(255, 255, 255, 0.06)",
  },
  cancelBtnFlagged: {
    backgroundColor: "rgba(16, 185, 129, 0.15)",
  },
  cancelBtnText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#94A3B8",
  },
});

