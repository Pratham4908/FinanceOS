import React, { useState } from "react";
import { Pressable, Text, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/constants/theme";
import { PresumptiveTaxModal } from "./PresumptiveTaxModal";
import * as Haptics from "expo-haptics";

interface PresumptiveTaxPillProps {
  compact?: boolean;
}

export function PresumptiveTaxPill({ compact = false }: PresumptiveTaxPillProps) {
  const { colors, isLight } = useTheme();
  const [modalVisible, setModalVisible] = useState(false);

  const styles = StyleSheet.create({
    pill: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      backgroundColor: isLight ? "#f0fdf4" : "#064e3b",
      paddingHorizontal: compact ? 10 : 14,
      paddingVertical: compact ? 6 : 8,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: isLight ? "#bbf7d0" : "#059669",
    },
    text: {
      fontSize: compact ? 11 : 12,
      fontWeight: "700",
      color: isLight ? "#166534" : "#a7f3d0",
    },
  });

  return (
    <>
      <Pressable
        style={styles.pill}
        onPress={() => {
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          setModalVisible(true);
        }}
        accessibilityRole="button"
        accessibilityLabel="Section 44ADA Presumptive Tax Calculator"
      >
        <Ionicons name="briefcase" size={compact ? 12 : 14} color={isLight ? "#166534" : "#a7f3d0"} />
        <Text style={styles.text}>44ADA Tax</Text>
      </Pressable>

      <PresumptiveTaxModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
      />
    </>
  );
}
