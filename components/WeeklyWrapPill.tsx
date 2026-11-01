import React, { useState } from "react";
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import * as Haptics from "expo-haptics";
import { WeeklyWrapStoryModal } from "./WeeklyWrapStoryModal";

interface WeeklyWrapPillProps {
  compact?: boolean;
}

export const WeeklyWrapPill: React.FC<WeeklyWrapPillProps> = ({ compact = false }) => {
  const [modalVisible, setModalVisible] = useState(false);

  const handlePress = () => {
    try {
      if (Platform.OS !== "web") {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
    } catch {}
    setModalVisible(true);
  };

  return (
    <>
      <Pressable
        onPress={handlePress}
        style={({ pressed }) => [
          styles.pillContainer,
          compact && styles.pillCompact,
          pressed && { opacity: 0.8, transform: [{ scale: 0.95 }] },
        ]}
      >
        <View style={styles.storyRing}>
          <Text style={styles.pillEmoji}>⚡</Text>
        </View>

        {!compact && <Text style={styles.pillText}>Weekly Wrap</Text>}
      </Pressable>

      <WeeklyWrapStoryModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
      />
    </>
  );
};

const styles = StyleSheet.create({
  pillContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 14,
    backgroundColor: "rgba(236, 72, 153, 0.12)",
    borderWidth: 1,
    borderColor: "rgba(236, 72, 153, 0.4)",
  },
  pillCompact: {
    paddingHorizontal: 6,
    paddingVertical: 4,
    borderRadius: 12,
  },
  storyRing: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "#EC4899",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#EC4899",
    shadowOpacity: 0.5,
    shadowRadius: 4,
    elevation: 3,
  },
  pillEmoji: {
    fontSize: 12,
  },
  pillText: {
    fontSize: 11,
    fontWeight: "800",
    color: "#F472B6",
    letterSpacing: 0.3,
  },
});

