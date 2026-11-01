import React, { useState } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import * as Haptics from "expo-haptics";
import { Ionicons } from "@expo/vector-icons";
import { LoanPrepaymentModal } from "./LoanPrepaymentModal";

interface LoanPrepaymentPillProps {
  compact?: boolean;
  totalDebt?: number;
}

export const LoanPrepaymentPill: React.FC<LoanPrepaymentPillProps> = ({
  compact = false,
  totalDebt = 3500000,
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
        accessibilityLabel="Open Loan Prepayment & EMI Accelerator"
      >
        <Ionicons name="calculator" size={compact ? 12 : 14} color="#38BDF8" />
        {!compact && <Text style={styles.pillText}>EMI Accelerator</Text>}
        {!compact && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>Save ₹10L+</Text>
          </View>
        )}
      </Pressable>

      <LoanPrepaymentModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        initialPrincipal={totalDebt}
      />
    </>
  );
};

const styles = StyleSheet.create({
  pill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(56, 189, 248, 0.12)",
    borderWidth: 1,
    borderColor: "rgba(56, 189, 248, 0.35)",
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
    color: "#38BDF8",
    fontSize: 12,
    fontWeight: "700",
  },
  badge: {
    backgroundColor: "#38BDF8",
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

