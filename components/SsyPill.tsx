import React, { useState } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import * as Haptics from "expo-haptics";
import { Ionicons } from "@expo/vector-icons";
import { SsyVaultModal } from "./SsyVaultModal";

interface SsyPillProps {
  compact?: boolean;
}

export const SsyPill: React.FC<SsyPillProps> = ({ compact = false }) => {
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
        style={({ pressed }) => [
          styles.pill,
          compact && styles.pillCompact,
          pressed && styles.pillPressed,
        ]}
        onPress={handlePress}
        accessibilityRole="button"
        accessibilityLabel="Open Sukanya Samriddhi Yojana (SSY) Vault"
      >
        <Ionicons name="sparkles" size={compact ? 12 : 14} color="#EC4899" />
        {!compact && <Text style={styles.pillText}>SSY Vault</Text>}
        {!compact && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>8.2% EEE</Text>
          </View>
        )}
      </Pressable>

      <SsyVaultModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
      />
    </>
  );
};

const styles = StyleSheet.create({
  pill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(236, 72, 153, 0.12)",
    borderWidth: 1,
    borderColor: "rgba(236, 72, 153, 0.35)",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    gap: 6,
  },
  pillCompact: {
    paddingHorizontal: 6,
    paddingVertical: 4,
    borderRadius: 16,
    gap: 0,
  },
  pillPressed: {
    opacity: 0.75,
    transform: [{ scale: 0.96 }],
  },
  pillText: {
    color: "#EC4899",
    fontSize: 12,
    fontWeight: "700",
  },
  badge: {
    backgroundColor: "#EC4899",
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 8,
  },
  badgeText: {
    color: "#0F172A",
    fontSize: 9,
    fontWeight: "800",
  },
});

