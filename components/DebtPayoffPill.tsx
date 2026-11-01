import React, { useState } from "react";
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import * as Haptics from "expo-haptics";
import { Ionicons } from "@expo/vector-icons";
import { DebtPayoffStrategyModal } from "./DebtPayoffStrategyModal";
import { DebtItem } from "../lib/debtStrategy";

interface DebtPayoffPillProps {
  compact?: boolean;
  debts?: DebtItem[];
}

export const DebtPayoffPill: React.FC<DebtPayoffPillProps> = ({
  compact = false,
  debts,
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
        <Ionicons name="flame" size={12} color="#F43F5E" />
        {!compact && <Text style={styles.pillText}>Debt Payoff</Text>}
      </Pressable>

      <DebtPayoffStrategyModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        debts={debts}
      />
    </>
  );
};

const styles = StyleSheet.create({
  pillContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(244, 63, 94, 0.12)",
    borderWidth: 1,
    borderColor: "rgba(244, 63, 94, 0.35)",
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
    color: "#F43F5E",
  },
});

