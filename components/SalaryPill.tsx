import React, { useState } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import * as Haptics from "expo-haptics";
import { Ionicons } from "@expo/vector-icons";
import { SalaryBreakdownModal } from "./SalaryBreakdownModal";

interface SalaryPillProps {
  compact?: boolean;
  annualSalary?: number;
}

export const SalaryPill: React.FC<SalaryPillProps> = ({
  compact = false,
  annualSalary = 1500000,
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
        accessibilityLabel="Open CTC vs In-Hand Salary Slip Deconstructor"
      >
        <Ionicons name="cash" size={compact ? 12 : 14} color="#14B8A6" />
        {!compact && <Text style={styles.pillText}>Salary Deconstructor</Text>}
        {!compact && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>In-Hand</Text>
          </View>
        )}
      </Pressable>

      <SalaryBreakdownModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        initialCtc={annualSalary}
      />
    </>
  );
};

const styles = StyleSheet.create({
  pill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(20, 184, 166, 0.12)",
    borderWidth: 1,
    borderColor: "rgba(20, 184, 166, 0.35)",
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
    color: "#14B8A6",
    fontSize: 12,
    fontWeight: "700",
  },
  badge: {
    backgroundColor: "#14B8A6",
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

