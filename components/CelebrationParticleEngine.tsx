import React, { useEffect, useRef } from "react";
import {
  Animated,
  Dimensions,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import * as Haptics from "expo-haptics";
import { Ionicons } from "@expo/vector-icons";

export interface CelebrationParticleEngineProps {
  visible: boolean;
  title?: string;
  subtitle?: string;
  rewardText?: string;
  onDismiss: () => void;
}

interface Particle {
  id: number;
  x: number;
  y: number;
  size: number;
  color: string;
  isCircle: boolean;
  animY: Animated.Value;
  animX: Animated.Value;
  animRotate: Animated.Value;
  animOpacity: Animated.Value;
}

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");

const CONFETTI_COLORS = [
  "#10B981", // Emerald
  "#34D399", // Mint
  "#F59E0B", // Gold
  "#FBBF24", // Yellow Gold
  "#38BDF8", // Cyan
  "#EC4899", // Rose
  "#A855F7", // Purple
  "#FFFFFF", // Sparkle White
];

export function CelebrationParticleEngine({
  visible,
  title = "Milestone Achieved! 🎉",
  subtitle = "You just unlocked a financial win!",
  rewardText = "+50 Saver XP Added",
  onDismiss,
}: CelebrationParticleEngineProps) {
  const particles = useRef<Particle[]>([]).current;
  const modalScale = useRef(new Animated.Value(0.6)).current;
  const modalOpacity = useRef(new Animated.Value(0)).current;

  // Initialize 45 particles if empty
  if (particles.length === 0) {
    for (let i = 0; i < 45; i++) {
      particles.push({
        id: i,
        x: (SCREEN_WIDTH / 2) + (Math.random() - 0.5) * 100,
        y: SCREEN_HEIGHT * 0.35,
        size: Math.floor(Math.random() * 8) + 6,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        isCircle: i % 3 === 0,
        animY: new Animated.Value(0),
        animX: new Animated.Value(0),
        animRotate: new Animated.Value(0),
        animOpacity: new Animated.Value(1),
      });
    }
  }

  useEffect(() => {
    if (visible) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

      // Reset and trigger modal pop-in
      modalScale.setValue(0.6);
      modalOpacity.setValue(0);

      Animated.parallel([
        Animated.spring(modalScale, {
          toValue: 1,
          friction: 6,
          tension: 40,
          useNativeDriver: Platform.OS !== "web",
        }),
        Animated.timing(modalOpacity, {
          toValue: 1,
          duration: 200,
          useNativeDriver: Platform.OS !== "web",
        }),
      ]).start();

      // Launch particles explosion
      const animations = particles.map((p) => {
        const angle = Math.random() * Math.PI * 2;
        const velocity = Math.random() * 220 + 100;
        const targetX = Math.cos(angle) * velocity;
        const targetY = Math.sin(angle) * velocity + (Math.random() * 300 + 150); // Gravity falls down

        p.animX.setValue(0);
        p.animY.setValue(0);
        p.animRotate.setValue(0);
        p.animOpacity.setValue(1);

        return Animated.parallel([
          Animated.timing(p.animX, {
            toValue: targetX,
            duration: 2400 + Math.random() * 600,
            useNativeDriver: Platform.OS !== "web",
          }),
          Animated.timing(p.animY, {
            toValue: targetY,
            duration: 2400 + Math.random() * 600,
            useNativeDriver: Platform.OS !== "web",
          }),
          Animated.timing(p.animRotate, {
            toValue: Math.random() * 720 - 360,
            duration: 2400,
            useNativeDriver: Platform.OS !== "web",
          }),
          Animated.sequence([
            Animated.delay(1800),
            Animated.timing(p.animOpacity, {
              toValue: 0,
              duration: 800,
              useNativeDriver: Platform.OS !== "web",
            }),
          ]),
        ]);
      });

      Animated.parallel(animations).start();
    }
  }, [visible]);

  if (!visible) return null;

  return (
    <Modal
      transparent
      visible={visible}
      animationType="none"
      onRequestClose={onDismiss}
    >
      <View style={styles.overlay}>
        {/* Confetti Particles Shower */}
        {particles.map((p) => {
          const rotate = p.animRotate.interpolate({
            inputRange: [-360, 360],
            outputRange: ["-360deg", "360deg"],
          });

          return (
            <Animated.View
              key={p.id}
              pointerEvents="none"
              style={[
                styles.particle,
                {
                  left: p.x,
                  top: p.y,
                  width: p.size,
                  height: p.isCircle ? p.size : p.size * 1.6,
                  borderRadius: p.isCircle ? p.size / 2 : 2,
                  backgroundColor: p.color,
                  opacity: p.animOpacity,
                  transform: [
                    { translateX: p.animX },
                    { translateY: p.animY },
                    { rotate },
                  ],
                },
              ]}
            />
          );
        })}

        {/* Backdrop overlay */}
        <Pressable style={styles.backdrop} onPress={onDismiss} />

        {/* Milestone Card Popup */}
        <Animated.View
          style={[
            styles.card,
            {
              transform: [{ scale: modalScale }],
              opacity: modalOpacity,
            },
          ]}
        >
          {/* Glowing Trophy Icon */}
          <View style={styles.trophyContainer}>
            <View style={styles.trophyGlow} />
            <Ionicons name="trophy" size={42} color="#F59E0B" />
          </View>

          <Text style={styles.cardTitle}>{title}</Text>
          <Text style={styles.cardSubtitle}>{subtitle}</Text>

          {/* Reward XP Badge */}
          <View style={styles.rewardPill}>
            <Ionicons name="sparkles" size={14} color="#10B981" />
            <Text style={styles.rewardText}>{rewardText}</Text>
          </View>

          {/* Claim / Dismiss Button */}
          <Pressable
            style={styles.claimButton}
            onPress={() => {
              void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              onDismiss();
            }}
          >
            <Text style={styles.claimButtonText}>Awesome! Claim Win</Text>
          </Pressable>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: "center",
    alignItems: "center",
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(3, 7, 18, 0.75)",
  },
  particle: {
    position: "absolute",
    zIndex: 99,
  },
  card: {
    width: Math.min(340, SCREEN_WIDTH - 40),
    backgroundColor: "#0B1320",
    borderRadius: 24,
    padding: 24,
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: "rgba(245, 158, 11, 0.4)",
    shadowColor: "#F59E0B",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.35,
    shadowRadius: 20,
    elevation: 12,
    zIndex: 100,
  },
  trophyContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "rgba(245, 158, 11, 0.15)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
    borderWidth: 2,
    borderColor: "rgba(245, 158, 11, 0.4)",
  },
  trophyGlow: {
    position: "absolute",
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: "rgba(245, 158, 11, 0.2)",
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: "900",
    color: "#FFFFFF",
    textAlign: "center",
    letterSpacing: -0.4,
  },
  cardSubtitle: {
    fontSize: 13,
    fontWeight: "600",
    color: "rgba(255, 255, 255, 0.7)",
    textAlign: "center",
    marginTop: 6,
    lineHeight: 18,
  },
  rewardPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(16, 185, 129, 0.15)",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    gap: 6,
    marginTop: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "rgba(16, 185, 129, 0.35)",
  },
  rewardText: {
    fontSize: 12,
    fontWeight: "900",
    color: "#34D399",
    letterSpacing: 0.3,
  },
  claimButton: {
    width: "100%",
    backgroundColor: "#10B981",
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center",
    shadowColor: "#10B981",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 4,
  },
  claimButtonText: {
    fontSize: 14,
    fontWeight: "900",
    color: "#052E16",
    letterSpacing: 0.3,
  },
});
