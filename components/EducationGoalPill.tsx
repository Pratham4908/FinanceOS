import React, { useState } from "react";
import { Pressable, Text, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/constants/theme";
import { EducationGoalModal } from "./EducationGoalModal";
import * as Haptics from "expo-haptics";

interface EducationGoalPillProps {
  compact?: boolean;
}

export function EducationGoalPill({ compact = false }: EducationGoalPillProps) {
  const { colors, isLight } = useTheme();
  const [modalVisible, setModalVisible] = useState(false);

  const styles = StyleSheet.create({
    pill: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      backgroundColor: isLight ? "#eef2ff" : "#1e1b4b",
      paddingHorizontal: compact ? 10 : 14,
      paddingVertical: compact ? 6 : 8,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: isLight ? "#c7d2fe" : "#3730a3",
    },
    text: {
      fontSize: compact ? 11 : 12,
      fontWeight: "700",
      color: isLight ? "#4338ca" : "#c7d2fe",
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
        accessibilityLabel="College Higher Education Inflation Projector"
      >
        <Ionicons name="school" size={compact ? 12 : 14} color={isLight ? "#4338ca" : "#c7d2fe"} />
        <Text style={styles.text}>College SIP</Text>
      </Pressable>

      <EducationGoalModal visible={modalVisible} onClose={() => setModalVisible(false)} />
    </>
  );
}

