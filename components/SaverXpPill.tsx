import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSaverXp } from "../lib/xpLevelSystem";
import { SaverLevelUpModal } from "./SaverLevelUpModal";

interface SaverXpPillProps {
  compact?: boolean;
}

export const SaverXpPill: React.FC<SaverXpPillProps> = ({ compact = false }) => {
  const [modalOpen, setModalOpen] = useState(false);
  const { currentRank, profile } = useSaverXp();

  return (
    <>
      <Pressable
        style={[
          styles.pill,
          compact ? styles.compactPill : styles.standardPill,
          { borderColor: currentRank.color + "45", backgroundColor: currentRank.color + "15" },
        ]}
        onPress={() => setModalOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`Saver Level ${currentRank.level}: ${currentRank.name} (${profile.totalXp} XP). Tap to view vault.`}
      >
        <Ionicons name="trophy" size={compact ? 12 : 14} color={currentRank.color} />
        <Text style={[styles.rankText, { color: currentRank.color }]}>
          Lv.{currentRank.level}
        </Text>
      </Pressable>

      <SaverLevelUpModal visible={modalOpen} onClose={() => setModalOpen(false)} />
    </>
  );
};

const styles = StyleSheet.create({
  pill: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 999,
    borderWidth: 1,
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
  rankText: {
    fontSize: 11,
    fontWeight: "800",
  },
});

