import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useStreakWheel } from "../lib/streakWheel";
import { DisciplineStreakWheelModal } from "./DisciplineStreakWheelModal";

interface StreakWheelPillProps {
  compact?: boolean;
}

export const StreakWheelPill: React.FC<StreakWheelPillProps> = ({ compact = false }) => {
  const [modalOpen, setModalOpen] = useState(false);
  const { streakData, canSpin } = useStreakWheel();

  return (
    <>
      <Pressable
        style={[
          styles.pill,
          compact ? styles.compactPill : styles.standardPill,
          canSpin && styles.pillAvailable,
        ]}
        onPress={() => setModalOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`Daily app check-in streak: ${streakData.currentStreak} days. Tap to record today's check-in.`}
      >
        <Ionicons name="flame" size={compact ? 13 : 15} color="#F59E0B" />
        <Text style={styles.streakText}>{streakData.currentStreak}d</Text>
        {canSpin && <View style={styles.availableDot} />}
      </Pressable>

      <DisciplineStreakWheelModal visible={modalOpen} onClose={() => setModalOpen(false)} />
    </>
  );
};

const styles = StyleSheet.create({
  pill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(245, 158, 11, 0.12)",
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "rgba(245, 158, 11, 0.3)",
  },
  standardPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    gap: 4,
  },
  compactPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    gap: 4,
  },
  pillAvailable: {
    borderColor: "#F59E0B",
  },
  streakText: {
    fontSize: 11,
    fontWeight: "800",
    color: "#F59E0B",
  },
  availableDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: "#F59E0B",
    marginLeft: 2,
  },
});

