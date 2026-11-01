import React, { useState } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import * as Haptics from "expo-haptics";
import { Ionicons } from "@expo/vector-icons";
import { InflationErosionModal } from "./InflationErosionModal";

interface InflationPillProps {
  compact?: boolean;
  cashBalance?: number;
}

export const InflationPill: React.FC<InflationPillProps> = ({
  compact = false,
  cashBalance = 100000,
}) => {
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
        accessibilityLabel="Open Inflation Purchasing Power Erosion Simulator"
      >
        <Ionicons name="trending-down" size={compact ? 12 : 14} color="#F97316" />
        {!compact && <Text style={styles.pillText}>Inflation Index</Text>}
        {!compact && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>6% CPI</Text>
          </View>
        )}
      </Pressable>

      <InflationErosionModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        initialPrincipal={cashBalance}
      />
    </>
  );
};

const styles = StyleSheet.create({
  pill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(249, 115, 22, 0.12)",
    borderWidth: 1,
    borderColor: "rgba(249, 115, 22, 0.35)",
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
    color: "#F97316",
    fontSize: 12,
    fontWeight: "700",
  },
  badge: {
    backgroundColor: "#F97316",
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

