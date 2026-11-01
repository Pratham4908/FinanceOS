import React, { useState } from "react";
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
} from "react-native";
import * as Haptics from "expo-haptics";
import { Ionicons } from "@expo/vector-icons";
import { IncomeTaxComparatorModal } from "./IncomeTaxComparatorModal";

interface IncomeTaxPillProps {
  compact?: boolean;
  annualIncome?: number;
}

export const IncomeTaxPill: React.FC<IncomeTaxPillProps> = ({
  compact = false,
  annualIncome = 1500000,
}) => {
  const [modalVisible, setModalVisible] = useState(false);

  const handleOpen = () => {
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
        onPress={handleOpen}
        style={({ pressed }) => [
          styles.pillContainer,
          compact && styles.pillCompact,
          pressed && { opacity: 0.85, transform: [{ scale: 0.96 }] },
        ]}
      >
        <Ionicons name="receipt-outline" size={12} color="#10B981" />
        {!compact && <Text style={styles.pillText}>Tax Comparator</Text>}
      </Pressable>

      <IncomeTaxComparatorModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        defaultAnnualIncome={annualIncome}
      />
    </>
  );
};

const styles = StyleSheet.create({
  pillContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(16, 185, 129, 0.12)",
    borderWidth: 1,
    borderColor: "rgba(16, 185, 129, 0.35)",
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 14,
  },
  pillCompact: {
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: 12,
  },
  pillText: {
    fontSize: 10,
    fontWeight: "800",
    color: "#10B981",
  },
});

