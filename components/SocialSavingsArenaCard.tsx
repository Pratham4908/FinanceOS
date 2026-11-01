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
  boostGoalContribution,
  calculateGoalProgress,
  INITIAL_SAVINGS_GOALS,
  SavingsGoalArenaItem,
} from "../lib/savingsArena";

export const SocialSavingsArenaCard: React.FC = () => {
  const [goals, setGoals] = useState<SavingsGoalArenaItem[]>(INITIAL_SAVINGS_GOALS);
  const [selectedGoalId, setSelectedGoalId] = useState<string>(INITIAL_SAVINGS_GOALS[0].id);

  const activeGoal = goals.find((g) => g.id === selectedGoalId) || goals[0];
  const progress = calculateGoalProgress(activeGoal);

  const handleBoost = (amount: number) => {
    try {
      if (Platform.OS !== "web") {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    } catch {}

    setGoals((prev) =>
      prev.map((g) => (g.id === activeGoal.id ? boostGoalContribution(g, amount) : g))
    );
  };

  const handleCheer = () => {
    try {
      if (Platform.OS !== "web") {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      }
    } catch {}

    setGoals((prev) =>
      prev.map((g) =>
        g.id === activeGoal.id ? { ...g, cheerCount: g.cheerCount + 1 } : g
      )
    );
  };

  return (
    <View style={styles.cardContainer}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={[styles.iconBox, { backgroundColor: activeGoal.accentColor + "22" }]}>
            <Ionicons name={activeGoal.icon as any} size={18} color={activeGoal.accentColor} />
          </View>
          <View>
            <Text style={styles.title}>SOCIAL SAVINGS SQUAD ARENA</Text>
            <Text style={styles.subtitle}>Collaborative Targets • Peer Motivation</Text>
          </View>
        </View>

        <Pressable
          onPress={handleCheer}
          style={({ pressed }) => [
            styles.cheerButton,
            pressed && { transform: [{ scale: 0.95 }] },
          ]}
        >
          <Text style={styles.cheerEmoji}>🔥</Text>
          <Text style={styles.cheerCountText}>{activeGoal.cheerCount}</Text>
        </Pressable>
      </View>

      {/* Goal Selector Tabs */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.tabsRow}
      >
        {goals.map((g) => {
          const isSelected = g.id === selectedGoalId;
          const gProgress = calculateGoalProgress(g);

          return (
            <Pressable
              key={g.id}
              onPress={() => setSelectedGoalId(g.id)}
              style={[
                styles.goalTab,
                isSelected && {
                  borderColor: g.accentColor,
                  backgroundColor: "rgba(255, 255, 255, 0.08)",
                },
              ]}
            >
              <Ionicons
                name={g.icon as any}
                size={14}
                color={isSelected ? g.accentColor : "#94A3B8"}
              />
              <Text
                style={[
                  styles.goalTabTitle,
                  isSelected && { color: "#FFFFFF", fontWeight: "800" },
                ]}
                numberOfLines={1}
              >
                {g.title}
              </Text>
              <Text style={[styles.goalTabPct, { color: g.accentColor }]}>
                {gProgress.formattedPercent}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Hero Goal Card */}
      <View style={[styles.heroBox, { borderLeftColor: activeGoal.accentColor }]}>
        <View style={styles.heroTopRow}>
          <View>
            <Text style={styles.heroGoalName}>{activeGoal.title}</Text>
            <Text style={styles.heroAmountRow}>
              <Text style={[styles.heroCurrentText, { color: activeGoal.accentColor }]}>
                ₹{activeGoal.currentAmount.toLocaleString("en-IN")}
              </Text>
              <Text style={styles.heroTargetText}>
                {" "}/ ₹{activeGoal.targetAmount.toLocaleString("en-IN")}
              </Text>
            </Text>
          </View>

          <View style={styles.daysBadge}>
            <Ionicons name="time-outline" size={12} color="#94A3B8" />
            <Text style={styles.daysText}>{progress.daysRemaining}d left</Text>
          </View>
        </View>

        {/* Progress Bar */}
        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              {
                width: `${progress.percent}%`,
                backgroundColor: activeGoal.accentColor,
              },
            ]}
          />
        </View>

        {/* Milestones Row */}
        <View style={styles.milestonesRow}>
          {activeGoal.milestones.map((m) => (
            <View
              key={m.percent}
              style={[
                styles.milestonePill,
                m.unlocked
                  ? { backgroundColor: activeGoal.accentColor + "22", borderColor: activeGoal.accentColor }
                  : styles.milestoneLocked,
              ]}
            >
              <Ionicons
                name={m.unlocked ? "checkmark-circle" : "lock-closed"}
                size={11}
                color={m.unlocked ? activeGoal.accentColor : "#64748B"}
              />
              <Text
                style={[
                  styles.milestoneText,
                  m.unlocked ? { color: "#FFFFFF" } : { color: "#64748B" },
                ]}
              >
                {m.percent}%
              </Text>
            </View>
          ))}
        </View>
      </View>

      {/* Contributors & Peer Accountability Squad */}
      <View style={styles.squadBox}>
        <Text style={styles.sectionLabel}>SQUAD CONTRIBUTORS ({activeGoal.contributors.length})</Text>
        <View style={styles.contributorsRow}>
          {activeGoal.contributors.map((c) => (
            <View key={c.id} style={styles.contributorItem}>
              <View style={[styles.avatarCircle, { backgroundColor: c.avatarColor }]}>
                <Text style={styles.avatarInitial}>{c.name.charAt(0)}</Text>
              </View>
              <View style={styles.contributorDetails}>
                <Text style={styles.contributorName}>{c.name}</Text>
                <Text style={styles.contributorMeta}>
                  ₹{c.contributedAmount.toLocaleString("en-IN")} • {c.streakDays}d streak
                </Text>
              </View>
            </View>
          ))}
        </View>
      </View>

      {/* Action Boost Buttons */}
      <View style={styles.actionsRow}>
        <Pressable
          onPress={() => handleBoost(1000)}
          style={({ pressed }) => [
            styles.boostButton,
            { backgroundColor: activeGoal.accentColor },
            pressed && { opacity: 0.85, transform: [{ scale: 0.98 }] },
          ]}
        >
          <Ionicons name="flash" size={14} color="#000000" />
          <Text style={styles.boostButtonText}>+₹1,000 Boost</Text>
        </Pressable>

        <Pressable
          onPress={() => handleBoost(5000)}
          style={({ pressed }) => [
            styles.boostButtonSecondary,
            pressed && { backgroundColor: "rgba(255, 255, 255, 0.12)" },
          ]}
        >
          <Ionicons name="sparkles" size={14} color={activeGoal.accentColor} />
          <Text style={[styles.boostButtonSecondaryText, { color: activeGoal.accentColor }]}>
            +₹5,000 Turbo
          </Text>
        </Pressable>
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
  cheerButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(245, 158, 11, 0.15)",
    borderWidth: 1,
    borderColor: "rgba(245, 158, 11, 0.35)",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
  },
  cheerEmoji: {
    fontSize: 13,
  },
  cheerCountText: {
    fontSize: 11,
    fontWeight: "800",
    color: "#F59E0B",
  },
  tabsRow: {
    gap: 8,
    paddingVertical: 2,
  },
  goalTab: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: "rgba(255, 255, 255, 0.04)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
  },
  goalTabTitle: {
    fontSize: 12,
    color: "#94A3B8",
    fontWeight: "600",
    maxWidth: 120,
  },
  goalTabPct: {
    fontSize: 11,
    fontWeight: "800",
  },
  heroBox: {
    backgroundColor: "#0D131F",
    borderRadius: 16,
    padding: 14,
    borderLeftWidth: 4,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.06)",
    gap: 10,
  },
  heroTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  heroGoalName: {
    fontSize: 14,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  heroAmountRow: {
    marginTop: 4,
  },
  heroCurrentText: {
    fontSize: 17,
    fontWeight: "900",
  },
  heroTargetText: {
    fontSize: 12,
    color: "#64748B",
    fontWeight: "600",
  },
  daysBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(255, 255, 255, 0.06)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  daysText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#94A3B8",
  },
  progressTrack: {
    height: 8,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    borderRadius: 4,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 4,
  },
  milestonesRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 4,
  },
  milestonePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
  },
  milestoneLocked: {
    backgroundColor: "rgba(255, 255, 255, 0.03)",
    borderColor: "rgba(255, 255, 255, 0.06)",
  },
  milestoneText: {
    fontSize: 10,
    fontWeight: "700",
  },
  squadBox: {
    backgroundColor: "#0D131F",
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.05)",
    gap: 8,
  },
  sectionLabel: {
    fontSize: 10,
    fontWeight: "800",
    color: "#64748B",
    letterSpacing: 0.6,
  },
  contributorsRow: {
    gap: 8,
  },
  contributorItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  avatarCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarInitial: {
    color: "#000000",
    fontSize: 12,
    fontWeight: "900",
  },
  contributorDetails: {
    flex: 1,
  },
  contributorName: {
    fontSize: 12,
    fontWeight: "700",
    color: "#E2E8F0",
  },
  contributorMeta: {
    fontSize: 10,
    color: "#94A3B8",
  },
  actionsRow: {
    flexDirection: "row",
    gap: 10,
  },
  boostButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
  },
  boostButtonText: {
    fontSize: 12,
    fontWeight: "800",
    color: "#000000",
  },
  boostButtonSecondary: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: "rgba(255, 255, 255, 0.06)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)",
  },
  boostButtonSecondaryText: {
    fontSize: 12,
    fontWeight: "800",
  },
});

