import React, { useState } from "react";
import { Pressable, Text, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/constants/theme";
import { Form15SentinelModal } from "./Form15SentinelModal";
import * as Haptics from "expo-haptics";

interface Form15SentinelPillProps {
  compact?: boolean;
}

export function Form15SentinelPill({ compact = false }: Form15SentinelPillProps) {
  const { colors, isLight } = useTheme();
  const [modalVisible, setModalVisible] = useState(false);

  const styles = StyleSheet.create({
    pill: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      backgroundColor: isLight ? "#eff6ff" : "#1e293b",
      paddingHorizontal: compact ? 10 : 14,
      paddingVertical: compact ? 6 : 8,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: isLight ? "#bfdbfe" : "#3b82f6",
    },
    text: {
      fontSize: compact ? 11 : 12,
      fontWeight: "700",
      color: isLight ? "#2563eb" : "#93c5fd",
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
        accessibilityLabel="Form 15G / 15H Sentinel"
      >
        <Ionicons name="document-text" size={compact ? 12 : 14} color={isLight ? "#2563eb" : "#93c5fd"} />
        <Text style={styles.text}>Form 15G / 15H</Text>
      </Pressable>

      <Form15SentinelModal visible={modalVisible} onClose={() => setModalVisible(false)} />
    </>
  );
}

export default Form15SentinelPill;

