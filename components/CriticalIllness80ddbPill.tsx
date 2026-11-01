import React, { useState } from "react";
import { Pressable, Text, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/constants/theme";
import { CriticalIllness80ddbModal } from "./CriticalIllness80ddbModal";
import * as Haptics from "expo-haptics";

interface CriticalIllness80ddbPillProps {
  compact?: boolean;
}

export function CriticalIllness80ddbPill({ compact = false }: CriticalIllness80ddbPillProps) {
  const { colors, isLight } = useTheme();
  const [modalVisible, setModalVisible] = useState(false);

  const styles = StyleSheet.create({
    pill: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      backgroundColor: isLight ? "#fef2f2" : "#450a0a",
      paddingHorizontal: compact ? 10 : 14,
      paddingVertical: compact ? 6 : 8,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: isLight ? "#fecaca" : "#b91c1c",
    },
    text: {
      fontSize: compact ? 11 : 12,
      fontWeight: "700",
      color: isLight ? "#b91c1c" : "#fca5a5",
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
        accessibilityLabel="Section 80DDB Critical Illness Medical Shield"
      >
        <Ionicons name="medkit" size={compact ? 12 : 14} color={isLight ? "#b91c1c" : "#fca5a5"} />
        <Text style={styles.text}>Sec 80DDB Medical</Text>
      </Pressable>

      <CriticalIllness80ddbModal visible={modalVisible} onClose={() => setModalVisible(false)} />
    </>
  );
}

export default CriticalIllness80ddbPill;

