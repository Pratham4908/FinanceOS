import React, { useState } from "react";
import { Pressable, Text, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/constants/theme";
import { LeaveEncashmentModal } from "./LeaveEncashmentModal";
import * as Haptics from "expo-haptics";

interface LeaveEncashmentPillProps {
  compact?: boolean;
}

export function LeaveEncashmentPill({ compact = false }: LeaveEncashmentPillProps) {
  const { colors, isLight } = useTheme();
  const [modalVisible, setModalVisible] = useState(false);

  const styles = StyleSheet.create({
    pill: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      backgroundColor: isLight ? "#ecfdf5" : "#064e3b",
      paddingHorizontal: compact ? 10 : 14,
      paddingVertical: compact ? 6 : 8,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: isLight ? "#a7f3d0" : "#059669",
    },
    text: {
      fontSize: compact ? 11 : 12,
      fontWeight: "700",
      color: isLight ? "#047857" : "#6ee7b7",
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
        accessibilityLabel="Leave Encashment Exemption"
      >
        <Ionicons name="calendar-outline" size={compact ? 12 : 14} color={isLight ? "#047857" : "#6ee7b7"} />
        <Text style={styles.text}>Leave Tax Exemption</Text>
      </Pressable>

      <LeaveEncashmentModal visible={modalVisible} onClose={() => setModalVisible(false)} />
    </>
  );
}

export default LeaveEncashmentPill;

