import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAmbientMood } from "../constants/ambientTheme";
import { AmbientTimeThemeModal } from "./AmbientTimeThemeModal";

interface AmbientMoodPillProps {
  compact?: boolean;
}

export const AmbientMoodPill: React.FC<AmbientMoodPillProps> = ({ compact = false }) => {
  const [modalOpen, setModalOpen] = useState(false);
  const { activeConfig, moodSetting } = useAmbientMood();

  return (
    <>
      <Pressable
        style={[
          styles.pill,
          compact ? styles.compactPill : styles.standardPill,
          { borderColor: activeConfig.primaryAccent + "40" },
        ]}
        onPress={() => setModalOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`Ambient Theme: ${activeConfig.name}. Tap to customize.`}
      >
        <View style={[styles.glowDot, { backgroundColor: activeConfig.primaryAccent }]} />
        <Ionicons name={activeConfig.icon} size={compact ? 12 : 14} color={activeConfig.primaryAccent} />
        {!compact && (
          <Text style={[styles.label, { color: activeConfig.primaryAccent }]}>
            {moodSetting === "auto" ? activeConfig.name.split(" ")[0] : activeConfig.name}
          </Text>
        )}
      </Pressable>

      <AmbientTimeThemeModal visible={modalOpen} onClose={() => setModalOpen(false)} />
    </>
  );
};

const styles = StyleSheet.create({
  pill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(15, 23, 42, 0.7)",
    borderRadius: 999,
    borderWidth: 1,
  },
  standardPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    gap: 6,
  },
  compactPill: {
    paddingHorizontal: 7,
    paddingVertical: 4,
    gap: 4,
  },
  glowDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  label: {
    fontSize: 11,
    fontWeight: "700",
  },
});

