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
import { TravelCurrencyConverterModal } from "./TravelCurrencyConverterModal";

interface TravelModePillProps {
  compact?: boolean;
}

export const TravelModePill: React.FC<TravelModePillProps> = ({ compact = false }) => {
  const [modalVisible, setModalVisible] = useState(false);
  const [isTravelActive, setIsTravelActive] = useState(false);
  const [activeCode, setActiveCode] = useState("USD");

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
          isTravelActive && styles.pillActive,
          compact && styles.pillCompact,
          pressed && { opacity: 0.85, transform: [{ scale: 0.96 }] },
        ]}
      >
        <Ionicons
          name={isTravelActive ? "airplane" : "globe-outline"}
          size={12}
          color={isTravelActive ? "#38BDF8" : "#94A3B8"}
        />
        {!compact && (
          <Text style={[styles.pillText, isTravelActive && styles.pillTextActive]}>
            {isTravelActive ? `Travel (${activeCode})` : "FX Converter"}
          </Text>
        )}
      </Pressable>

      <TravelCurrencyConverterModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        isTravelModeActive={isTravelActive}
        onToggleTravelMode={(active, curr) => {
          setIsTravelActive(active);
          setActiveCode(curr);
        }}
      />
    </>
  );
};

const styles = StyleSheet.create({
  pillContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)",
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 14,
  },
  pillActive: {
    backgroundColor: "rgba(56, 189, 248, 0.15)",
    borderColor: "rgba(56, 189, 248, 0.4)",
  },
  pillCompact: {
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: 12,
  },
  pillText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#94A3B8",
  },
  pillTextActive: {
    color: "#38BDF8",
    fontWeight: "800",
  },
});

