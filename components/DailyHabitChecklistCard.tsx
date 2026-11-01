import React, { useState } from "react";
import {
  Animated,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import * as Haptics from "expo-haptics";
import { Ionicons } from "@expo/vector-icons";
import { FinancialHabit, useDailyHabits } from "../lib/dailyHabits";
import { CelebrationParticleEngine } from "./CelebrationParticleEngine";

interface HabitItemRowProps {
  habit: FinancialHabit;
  onToggle: (id: string) => void;
}

const HabitItemRow: React.FC<HabitItemRowProps> = ({ habit, onToggle }) => {
  const [scaleAnim] = useState(new Animated.Value(1));

  const handlePress = () => {
    try {
      if (Platform.OS !== "web") {
        void Haptics.impactAsync(
          habit.completed
            ? Haptics.ImpactFeedbackStyle.Light
            : Haptics.ImpactFeedbackStyle.Medium
        );
      }
    } catch {}

    Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: 1.35,
        duration: 120,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 4,
        tension: 100,
        useNativeDriver: true,
      }),
    ]).start();

    onToggle(habit.id);
  };

  return (
    <Pressable
      style={[styles.habitRow, habit.completed && styles.habitRowCompleted]}
      onPress={handlePress}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: habit.completed }}
      accessibilityLabel={`${habit.title}. ${habit.completed ? "Completed" : "Not completed"}. Tap to toggle.`}
    >
      {/* Animated Bouncing Checkbox */}
      <Animated.View
        style={[
          styles.checkbox,
          habit.completed && styles.checkboxCompleted,
          { transform: [{ scale: scaleAnim }] },
        ]}
      >
        {habit.completed && (
          <Ionicons name="checkmark" size={16} color="#000000" />
        )}
      </Animated.View>

      {/* Habit Details */}
      <View style={styles.habitMeta}>
        <Text
          style={[
            styles.habitTitle,
            habit.completed && styles.habitTitleCompleted,
          ]}
        >
          {habit.title}
        </Text>
        <Text style={styles.habitSubtitle}>{habit.subtitle}</Text>
      </View>

      {/* XP Reward Badge */}
      <View
        style={[
          styles.xpBadge,
          habit.completed && styles.xpBadgeCompleted,
        ]}
      >
        <Ionicons
          name="flash"
          size={11}
          color={habit.completed ? "#10B981" : "#F59E0B"}
        />
        <Text
          style={[
            styles.xpBadgeText,
            habit.completed && { color: "#10B981" },
          ]}
        >
          +{habit.xpReward} XP
        </Text>
      </View>
    </Pressable>
  );
};

export const DailyHabitChecklistCard: React.FC = () => {
  const { habits, completedCount, isAllCompleted, toggleHabit } = useDailyHabits();
  const [showCelebration, setShowCelebration] = useState(false);

  const handleToggle = async (habitId: string) => {
    const wasAll = isAllCompleted;
    const updated = await toggleHabit(habitId);
    const nowAll = updated.every((h) => h.completed);

    if (!wasAll && nowAll) {
      setShowCelebration(true);
      try {
        if (Platform.OS !== "web") {
          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        }
      } catch {}
    }
  };

  const total = habits.length;
  const progressRatio = total > 0 ? completedCount / total : 0;

  return (
    <View style={styles.cardContainer}>
      {/* Card Header */}
      <View style={styles.cardHeader}>
        <View style={styles.cardHeaderLeft}>
          <View style={styles.iconBox}>
            <Ionicons name="checkbox-outline" size={18} color="#10B981" />
          </View>
          <View>
            <Text style={styles.cardHeaderTitle}>DAILY DISCIPLINE ROUTINE</Text>
            <Text style={styles.cardHeaderSub}>Small Daily Steps • Massive Wealth</Text>
          </View>
        </View>

        <View style={styles.progressPill}>
          <Text style={styles.progressPillText}>
            {completedCount}/{total} Done
          </Text>
        </View>
      </View>

      {/* Progress Bar */}
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${progressRatio * 100}%` }]} />
      </View>

      {/* Habits List */}
      <View style={styles.habitsList}>
        {habits.map((h) => (
          <HabitItemRow key={h.id} habit={h} onToggle={handleToggle} />
        ))}
      </View>

      {/* Completion Banner */}
      {isAllCompleted && (
        <View style={styles.completionBanner}>
          <Ionicons name="sparkles" size={16} color="#FBBF24" />
          <Text style={styles.completionBannerText}>
            All Habits Complete! +120 Daily XP Credited.
          </Text>
        </View>
      )}

      {/* Celebration Particle Engine overlay */}
      <CelebrationParticleEngine
        visible={showCelebration}
        onDismiss={() => setShowCelebration(false)}
        title="ALL DAILY HABITS COMPLETED!"
        subtitle="100% Financial Discipline Achieved"
        rewardText="+120 Wealth XP"
      />
    </View>
  );
};

const styles = StyleSheet.create({
  cardContainer: {
    backgroundColor: "#111625",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    padding: 16,
    marginVertical: 12,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  cardHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "rgba(16, 185, 129, 0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  cardHeaderTitle: {
    fontSize: 12,
    fontWeight: "800",
    color: "#F8FAFC",
    letterSpacing: 0.5,
  },
  cardHeaderSub: {
    fontSize: 11,
    color: "#94A3B8",
    marginTop: 1,
  },
  progressPill: {
    backgroundColor: "rgba(255, 255, 255, 0.06)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  progressPillText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#34D399",
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: "rgba(255, 255, 255, 0.06)",
    overflow: "hidden",
    marginBottom: 14,
  },
  progressFill: {
    height: "100%",
    backgroundColor: "#10B981",
  },
  habitsList: {
    gap: 8,
  },
  habitRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    borderRadius: 14,
    backgroundColor: "rgba(255, 255, 255, 0.03)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.06)",
    gap: 12,
  },
  habitRowCompleted: {
    backgroundColor: "rgba(16, 185, 129, 0.06)",
    borderColor: "rgba(16, 185, 129, 0.2)",
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: "rgba(255, 255, 255, 0.25)",
    alignItems: "center",
    justifyContent: "center",
  },
  checkboxCompleted: {
    backgroundColor: "#10B981",
    borderColor: "#10B981",
  },
  habitMeta: {
    flex: 1,
  },
  habitTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "#F8FAFC",
  },
  habitTitleCompleted: {
    color: "#94A3B8",
    textDecorationLine: "line-through",
  },
  habitSubtitle: {
    fontSize: 11,
    color: "#64748B",
    marginTop: 2,
  },
  xpBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: "rgba(245, 158, 11, 0.12)",
  },
  xpBadgeCompleted: {
    backgroundColor: "rgba(16, 185, 129, 0.12)",
  },
  xpBadgeText: {
    fontSize: 10,
    fontWeight: "800",
    color: "#F59E0B",
  },
  completionBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 12,
    padding: 10,
    borderRadius: 12,
    backgroundColor: "rgba(251, 191, 36, 0.12)",
    borderWidth: 1,
    borderColor: "rgba(251, 191, 36, 0.25)",
    justifyContent: "center",
  },
  completionBannerText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#FEF08A",
  },
});

