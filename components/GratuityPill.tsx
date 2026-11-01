import React, { useState } from "react";
import { Pressable, Text, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/constants/theme";
import { GratuityModal } from "./GratuityModal";
import * as Haptics from "expo-haptics";

interface GratuityPillProps {
  compact?: boolean;
}

export function GratuityPill({ compact = false }: GratuityPillProps) {
  const { colors, isLight } = useTheme();
  const [modalVisible, setModalVisible] = useState(false);

  const styles = StyleSheet.create({
    pill: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      backgroundColor: isLight ? "#eff6ff" : "#172554",
      paddingHorizontal: compact ? 10 : 14,
      paddingVertical: compact ? 6 : 8,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: isLight ? "#bfdbfe" : "#1d4ed8",
    },
    text: {
      fontSize: compact ? 11 : 12,
      fontWeight: "700",
      color: isLight ? "#1e40af" : "#93c5fd",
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
        accessibilityLabel="Gratuity Calculator"
      >
        <Ionicons name="ribbon" size={compact ? 12 : 14} color={isLight ? "#1e40af" : "#93c5fd"} />
        <Text style={styles.text}>Gratuity</Text>
      </Pressable>

      <GratuityModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
      />
    </>
  );
}
