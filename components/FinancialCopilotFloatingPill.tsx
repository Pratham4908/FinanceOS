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
import { FinancialCopilotDrawer } from "./FinancialCopilotDrawer";
import { FinancialContext } from "../lib/copilotAssistant";

interface FinancialCopilotFloatingPillProps {
  context?: Partial<FinancialContext>;
}

export const FinancialCopilotFloatingPill: React.FC<FinancialCopilotFloatingPillProps> = ({
  context,
}) => {
  const [drawerVisible, setDrawerVisible] = useState(false);

  const handleOpen = () => {
    try {
      if (Platform.OS !== "web") {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
    } catch {}
    setDrawerVisible(true);
  };

  return (
    <>
      <Pressable
        onPress={handleOpen}
        style={({ pressed }) => [
          styles.pillContainer,
          pressed && { opacity: 0.85, transform: [{ scale: 0.96 }] },
        ]}
      >
        <View style={styles.sparkleIconBox}>
          <Ionicons name="sparkles" size={13} color="#000000" />
        </View>
        <Text style={styles.pillText}>Copilot AI</Text>
      </Pressable>

      <FinancialCopilotDrawer
        visible={drawerVisible}
        onClose={() => setDrawerVisible(false)}
        context={context}
      />
    </>
  );
};

const styles = StyleSheet.create({
  pillContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(52, 211, 153, 0.15)",
    borderWidth: 1,
    borderColor: "rgba(52, 211, 153, 0.4)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 14,
  },
  sparkleIconBox: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "#34D399",
    alignItems: "center",
    justifyContent: "center",
  },
  pillText: {
    fontSize: 11,
    fontWeight: "900",
    color: "#34D399",
    letterSpacing: 0.3,
  },
});

