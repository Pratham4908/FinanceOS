import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useScratchCards } from "../lib/scratchCards";
import { MysteryScratchCardModal } from "./MysteryScratchCardModal";

interface ScratchCardPillProps {
  compact?: boolean;
}

export const ScratchCardPill: React.FC<ScratchCardPillProps> = ({ compact = false }) => {
  const [modalOpen, setModalOpen] = useState(false);
  const { unscratchedCount } = useScratchCards();

  return (
    <>
      <Pressable
        style={[
          styles.pill,
          compact ? styles.compactPill : styles.standardPill,
          unscratchedCount > 0 && styles.pillActive,
        ]}
        onPress={() => setModalOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`Mystery Cards: ${unscratchedCount} unrevealed. Tap to scratch.`}
      >
        <Ionicons name="sparkles" size={compact ? 12 : 14} color="#FBBF24" />
        <Text style={styles.labelText}>
          {compact ? `${unscratchedCount}` : `${unscratchedCount} Cards`}
        </Text>
      </Pressable>

      <MysteryScratchCardModal visible={modalOpen} onClose={() => setModalOpen(false)} />
    </>
  );
};

const styles = StyleSheet.create({
  pill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(251, 191, 36, 0.12)",
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "rgba(251, 191, 36, 0.3)",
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
  pillActive: {
    borderColor: "#FBBF24",
  },
  labelText: {
    fontSize: 11,
    fontWeight: "800",
    color: "#FBBF24",
  },
});

