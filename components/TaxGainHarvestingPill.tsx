import React, { useState } from "react";
import { Pressable, Text, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "@/constants/theme";
import { TaxGainHarvestingModal } from "./TaxGainHarvestingModal";
import * as Haptics from "expo-haptics";

interface TaxGainHarvestingPillProps {
  compact?: boolean;
}

export function TaxGainHarvestingPill({ compact = false }: TaxGainHarvestingPillProps) {
  const { colors, isLight } = useTheme();
  const [modalVisible, setModalVisible] = useState(false);

  const styles = StyleSheet.create({
    pill: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      backgroundColor: isLight ? "#f0fdf4" : "#052e16",
      paddingHorizontal: compact ? 10 : 14,
      paddingVertical: compact ? 6 : 8,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: isLight ? "#bbf7d0" : "#166534",
    },
    text: {
      fontSize: compact ? 11 : 12,
      fontWeight: "700",
      color: isLight ? "#15803d" : "#4ade80",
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
        accessibilityLabel="LTCG Tax Gain Harvesting"
      >
        <Ionicons name="leaf" size={compact ? 12 : 14} color={isLight ? "#15803d" : "#4ade80"} />
        <Text style={styles.text}>LTCG Harvesting</Text>
      </Pressable>

      <TaxGainHarvestingModal visible={modalVisible} onClose={() => setModalVisible(false)} />
    </>
  );
}

export default TaxGainHarvestingPill;

