import React, { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useStreakWheel } from "../lib/streakWheel";
import { DisciplineStreakWheelModal } from "./DisciplineStreakWheelModal";

interface SaverXpPillProps {
  compact?: boolean;
}

export const SaverXpPill: React.FC<SaverXpPillProps> = ({ compact = false }) => {
  const [modalOpen, setModalOpen] = useState(false);
  const { streakData, canSpin, ready } = useStreakWheel();
  const [points, setPoints] = useState(streakData.totalXp);

  useEffect(() => setPoints(streakData.totalXp), [streakData.totalXp]);

  return (
    <>
      <Pressable
        style={[styles.pill, compact ? styles.compact : styles.standard]}
        onPress={() => setModalOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`Daily check-in points: ${points}. ${canSpin ? "Check-in available." : "Already checked in today."} Tap to open.`}
      >
        <Ionicons name="sparkles-outline" size={compact ? 12 : 14} color="#FBBF24" />
        <Text style={styles.label}>{!ready ? "…" : `${points} pts`}</Text>
      </Pressable>
      <DisciplineStreakWheelModal
        visible={modalOpen}
        onClose={() => setModalOpen(false)}
        onSpinSaved={(data) => setPoints(data.totalXp)}
      />
    </>
  );
};

const styles = StyleSheet.create({
  pill: { flexDirection: "row", alignItems: "center", backgroundColor: "rgba(251,191,36,0.12)", borderRadius: 999, borderWidth: 1, borderColor: "rgba(251,191,36,0.3)" },
  standard: { paddingHorizontal: 10, paddingVertical: 5, gap: 4 },
  compact: { paddingHorizontal: 8, paddingVertical: 4, gap: 4 },
  label: { fontSize: 11, fontWeight: "800", color: "#FBBF24" },
});
