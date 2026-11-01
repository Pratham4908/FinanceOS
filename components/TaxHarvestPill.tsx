import React, { useState } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import * as Haptics from "expo-haptics";
import { Ionicons } from "@expo/vector-icons";
import { TaxLossHarvestingModal } from "./TaxLossHarvestingModal";
import { Holding } from "../lib/store";

interface TaxHarvestPillProps {
  compact?: boolean;
  holdings?: Holding[];
}

export const TaxHarvestPill: React.FC<TaxHarvestPillProps> = ({
  compact = false,
  holdings = [],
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
        accessibilityLabel="Open Tax-Loss Harvesting Engine"
      >
        <Ionicons name="shield-half" size={compact ? 12 : 14} color="#06B6D4" />
        {!compact && <Text style={styles.pillText}>Tax Harvesting</Text>}
        {!compact && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>Shield</Text>
          </View>
        )}
      </Pressable>

      <TaxLossHarvestingModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        holdings={holdings}
      />
    </>
  );
};

const styles = StyleSheet.create({
  pill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(6, 182, 212, 0.12)",
    borderWidth: 1,
    borderColor: "rgba(6, 182, 212, 0.35)",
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
    color: "#06B6D4",
    fontSize: 12,
    fontWeight: "700",
  },
  badge: {
    backgroundColor: "#06B6D4",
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
