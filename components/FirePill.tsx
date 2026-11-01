import React, { useState } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import * as Haptics from "expo-haptics";
import { Ionicons } from "@expo/vector-icons";
import { FireCalculatorModal } from "./FireCalculatorModal";

interface FirePillProps {
  compact?: boolean;
  currentNetWorth?: number;
  monthlyExpense?: number;
}

export const FirePill: React.FC<FirePillProps> = ({
  compact = false,
  currentNetWorth = 500000,
  monthlyExpense = 35000,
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
        accessibilityLabel="Open FIRE & Retirement Velocity Calculator"
      >
        <Ionicons name="flame" size={compact ? 12 : 14} color="#F59E0B" />
        {!compact && <Text style={styles.pillText}>FIRE Velocity</Text>}
        {!compact && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>Target</Text>
          </View>
        )}
      </Pressable>

      <FireCalculatorModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        initialNetWorth={currentNetWorth}
        initialMonthlyExpense={monthlyExpense}
      />
    </>
  );
};

const styles = StyleSheet.create({
  pill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(245, 158, 11, 0.12)",
    borderWidth: 1,
    borderColor: "rgba(245, 158, 11, 0.35)",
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
    color: "#F59E0B",
    fontSize: 12,
    fontWeight: "700",
  },
  badge: {
    backgroundColor: "#F59E0B",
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
