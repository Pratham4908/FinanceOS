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
import { MaskMode } from "../lib/stealthShutter";

interface StealthPeepShutterProps {
  onToggleShutter?: (isShutterClosed: boolean, mode: MaskMode) => void;
}

export const StealthPeepShutter: React.FC<StealthPeepShutterProps> = ({
  onToggleShutter,
}) => {
  const [isShutterClosed, setIsShutterClosed] = useState(false);
  const [isPeeking, setIsPeeking] = useState(false);
  const [mode, setMode] = useState<MaskMode>("asterisk");

  const handleToggle = () => {
    try {
      if (Platform.OS !== "web") {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      }
    } catch {}
    const nextState = !isShutterClosed;
    setIsShutterClosed(nextState);
    if (onToggleShutter) {
      onToggleShutter(nextState, mode);
    }
  };

  const handlePressInPeek = () => {
    try {
      if (Platform.OS !== "web") {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
    } catch {}
    setIsPeeking(true);
  };

  const handlePressOutPeek = () => {
    try {
      if (Platform.OS !== "web") {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
    } catch {}
    setIsPeeking(false);
  };

  return (
    <View style={styles.container}>
      <Pressable
        onPress={handleToggle}
        style={({ pressed }) => [
          styles.shutterPill,
          isShutterClosed && styles.shutterPillActive,
          pressed && { opacity: 0.8 },
        ]}
      >
        <Ionicons
          name={isShutterClosed ? "eye-off" : "eye-outline"}
          size={13}
          color={isShutterClosed ? "#F59E0B" : "#94A3B8"}
        />
        <Text style={[styles.shutterText, isShutterClosed && styles.shutterTextActive]}>
          {isShutterClosed ? "Peep Shield Active" : "Stealth Blind"}
        </Text>
      </Pressable>

      {isShutterClosed && (
        <Pressable
          onPressIn={handlePressInPeek}
          onPressOut={handlePressOutPeek}
          style={({ pressed }) => [
            styles.peekBtn,
            isPeeking && styles.peekBtnActive,
            pressed && { opacity: 0.9 },
          ]}
        >
          <Ionicons
            name={isPeeking ? "eye" : "finger-print-outline"}
            size={13}
            color={isPeeking ? "#10B981" : "#F59E0B"}
          />
          <Text style={[styles.peekText, isPeeking && { color: "#10B981" }]}>
            {isPeeking ? "Unmasked" : "Hold to Peek"}
          </Text>
        </Pressable>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  shutterPill: {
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
  shutterPillActive: {
    backgroundColor: "rgba(245, 158, 11, 0.15)",
    borderColor: "rgba(245, 158, 11, 0.4)",
  },
  shutterText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#94A3B8",
  },
  shutterTextActive: {
    color: "#F59E0B",
    fontWeight: "800",
  },
  peekBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(245, 158, 11, 0.12)",
    borderWidth: 1,
    borderColor: "rgba(245, 158, 11, 0.3)",
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 14,
  },
  peekBtnActive: {
    backgroundColor: "rgba(16, 185, 129, 0.15)",
    borderColor: "#10B981",
  },
  peekText: {
    fontSize: 10,
    fontWeight: "800",
    color: "#F59E0B",
  },
});

