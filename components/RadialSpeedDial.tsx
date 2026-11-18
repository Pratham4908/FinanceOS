import React, { useEffect, useRef } from "react";
import {
  Animated,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import * as Haptics from "expo-haptics";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export interface RadialSpeedDialProps {
  visible: boolean;
  onClose: () => void;
  onSelectAction: (action: "expense" | "income" | "transfer" | "sms" | "ai") => void;
}

interface ActionItem {
  id: "expense" | "income" | "transfer" | "sms" | "ai";
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  bgColor: string;
  angle: number; // in degrees for radial fan
  distance: number;
}

const ACTIONS: ActionItem[] = [
  {
    id: "expense",
    label: "Add Expense",
    icon: "arrow-down-circle",
    color: "#F43F5E",
    bgColor: "rgba(244, 63, 94, 0.2)",
    angle: 150,
    distance: 120,
  },
  {
    id: "income",
    label: "Add Income",
    icon: "arrow-up-circle",
    color: "#10B981",
    bgColor: "rgba(16, 185, 129, 0.2)",
    angle: 115,
    distance: 145,
  },
  {
    id: "transfer",
    label: "Transfer",
    icon: "swap-horizontal",
    color: "#38BDF8",
    bgColor: "rgba(56, 189, 248, 0.2)",
    angle: 80,
    distance: 155,
  },
  {
    id: "sms",
    label: "Sync SMS",
    icon: "chatbubble-ellipses",
    color: "#F59E0B",
    bgColor: "rgba(245, 158, 11, 0.2)",
    angle: 45,
    distance: 145,
  },
  {
    id: "ai",
    label: "Ask Bucky AI",
    icon: "sparkles",
    color: "#A855F7",
    bgColor: "rgba(168, 85, 247, 0.2)",
    angle: 15,
    distance: 120,
  },
];

export function RadialSpeedDial({
  visible,
  onClose,
  onSelectAction,
}: RadialSpeedDialProps) {
  const insets = useSafeAreaInsets();
  const animValue = useRef(new Animated.Value(0)).current;
  const rotateAnim = useRef(new Animated.Value(0)).current;
  const tabBarHeight = 60 + Math.max(insets.bottom, Platform.OS === "android" ? 6 : 10);
  const anchorBottom = tabBarHeight - 2;

  useEffect(() => {
    if (visible) {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

      Animated.parallel([
        Animated.spring(animValue, {
          toValue: 1,
          friction: 6,
          tension: 40,
          useNativeDriver: Platform.OS !== "web",
        }),
        Animated.spring(rotateAnim, {
          toValue: 1,
          friction: 6,
          tension: 40,
          useNativeDriver: Platform.OS !== "web",
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(animValue, {
          toValue: 0,
          duration: 180,
          useNativeDriver: Platform.OS !== "web",
        }),
        Animated.timing(rotateAnim, {
          toValue: 0,
          duration: 180,
          useNativeDriver: Platform.OS !== "web",
        }),
      ]).start();
    }
  }, [visible]);

  if (!visible) return null;

  const closeButtonRotate = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "135deg"],
  });

  const backdropOpacity = animValue.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 0.85],
  });

  return (
    <Modal
      transparent
      visible={visible}
      animationType="none"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        {/* Backdrop */}
        <Animated.View style={[styles.backdrop, { opacity: backdropOpacity }]}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Close quick actions"
          />
        </Animated.View>

        {/* Action Items Fan Container */}
        <View style={[styles.fanAnchor, { bottom: anchorBottom }]}>
          {ACTIONS.map((item, idx) => {
            const rad = (item.angle * Math.PI) / 180;
            const targetX = -Math.cos(rad) * item.distance;
            const targetY = -Math.sin(rad) * item.distance;

            const translateX = animValue.interpolate({
              inputRange: [0, 1],
              outputRange: [0, targetX],
            });

            const translateY = animValue.interpolate({
              inputRange: [0, 1],
              outputRange: [0, targetY],
            });

            const scale = animValue.interpolate({
              inputRange: [0, 0.5, 1],
              outputRange: [0, 1.15, 1],
            });

            const opacity = animValue.interpolate({
              inputRange: [0, 0.4, 1],
              outputRange: [0, 0.6, 1],
            });

            return (
              <Animated.View
                key={item.id}
                style={[
                  styles.actionWrapper,
                  {
                    transform: [{ translateX }, { translateY }, { scale }],
                    opacity,
                  },
                ]}
              >
                <Pressable
                  style={({ pressed }) => [
                    styles.actionCircle,
                    {
                      backgroundColor: item.bgColor,
                      borderColor: item.color,
                    },
                    pressed && { transform: [{ scale: 0.92 }] },
                  ]}
                  onPress={() => {
                    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    onSelectAction(item.id);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={item.label}
                  accessibilityHint={`Open ${item.label.toLocaleLowerCase()}`}
                >
                  <Ionicons name={item.icon} size={22} color={item.color} />
                </Pressable>

                <View style={styles.labelPill}>
                  <Text style={styles.labelText} numberOfLines={1}>
                    {item.label}
                  </Text>
                </View>
              </Animated.View>
            );
          })}

          {/* Central Pulsing Close Button */}
          <Pressable
            style={styles.closeBtn}
            onPress={() => {
              void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              onClose();
            }}
            accessibilityRole="button"
            accessibilityLabel="Close quick actions"
          >
            <Animated.View style={{ transform: [{ rotate: closeButtonRotate }] }}>
              <Ionicons name="add" size={32} color="#052E16" />
            </Animated.View>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: "flex-end",
    alignItems: "center",
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "#050B14",
  },
  fanAnchor: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
    width: 64,
    height: 64,
  },
  actionWrapper: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
  },
  actionCircle: {
    width: 50,
    height: 50,
    borderRadius: 25,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 8,
    elevation: 8,
  },
  labelPill: {
    backgroundColor: "rgba(15, 23, 42, 0.92)",
    width: 106,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    marginTop: 4,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.15)",
  },
  labelText: {
    fontSize: 9.5,
    fontWeight: "800",
    color: "#FFFFFF",
    letterSpacing: 0.3,
    textAlign: "center",
  },
  closeBtn: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#10B981",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#10B981",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.6,
    shadowRadius: 12,
    elevation: 10,
    borderWidth: 3,
    borderColor: "#064E3B",
  },
});
