import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Easing,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import * as Haptics from "expo-haptics";
import { Ionicons } from "@expo/vector-icons";
import {
  STREAK_WHEEL_SEGMENTS,
  StreakWheelSegment,
  useStreakWheel,
  StreakData,
} from "../lib/streakWheel";
import { CelebrationParticleEngine } from "./CelebrationParticleEngine";

interface DisciplineStreakWheelModalProps {
  visible: boolean;
  onClose: () => void;
  onSpinSaved?: (data: StreakData) => void;
}

export const DisciplineStreakWheelModal: React.FC<DisciplineStreakWheelModalProps> = ({
  visible,
  onClose,
  onSpinSaved,
}) => {
  const { streakData, canSpin, ready, recordSpin, segments } = useStreakWheel();

  const [isSpinning, setIsSpinning] = useState(false);
  const [winningSegment, setWinningSegment] = useState<StreakWheelSegment | null>(null);
  const [showCelebration, setShowCelebration] = useState(false);
  const [spinError, setSpinError] = useState<string | null>(null);

  const spinAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(350)).current;

  useEffect(() => {
    if (visible) {
      setWinningSegment(null);
      setShowCelebration(false);
      setSpinError(null);
      setIsSpinning(false);
      spinAnim.setValue(0);

      Animated.spring(slideAnim, {
        toValue: 0,
        damping: 24,
        stiffness: 220,
        useNativeDriver: true,
      }).start();
    } else {
      slideAnim.setValue(350);
    }
  }, [visible, slideAnim, spinAnim]);

  const handleSpin = () => {
    if (isSpinning || !canSpin) return;
    setIsSpinning(true);
    setWinningSegment(null);
    setShowCelebration(false);
    setSpinError(null);

    try {
      if (Platform.OS !== "web") {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
      }
    } catch {}

    // Random winner index
    const segmentCount = segments.length;
    const winnerIdx = Math.floor(Math.random() * segmentCount);
    const chosen = segments[winnerIdx];

    // Calculate rotation: 5 full turns (1800 deg) + angle for segment
    const segmentAngle = 360 / segmentCount;
    // Segment 0 starts at 0 deg, each occupies segmentAngle
    const targetAngle = 360 * 5 + (360 - winnerIdx * segmentAngle - segmentAngle / 2);

    spinAnim.setValue(0);

    Animated.timing(spinAnim, {
      toValue: targetAngle,
      duration: 3800,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start(async ({ finished }) => {
      if (!finished) {
        setIsSpinning(false);
        return;
      }
      try {
        const saved = await recordSpin(chosen);
        if (!saved) {
          setSpinError("Today's check-in was already recorded or could not be saved.");
          setIsSpinning(false);
          return;
        }
        onSpinSaved?.(saved);
      } catch {
        setSpinError("The result could not be saved on this device. Please try again.");
        setIsSpinning(false);
        return;
      }
      setIsSpinning(false);
      setWinningSegment(chosen);
      setShowCelebration(true);

      try {
        if (Platform.OS !== "web") {
          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        }
      } catch {}

    });
  };

  const spinInterpolation = spinAnim.interpolate({
    inputRange: [0, 360],
    outputRange: ["0deg", "360deg"],
  });

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Pressable
          style={styles.backdrop}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Close Streak Wheel"
        />

        <Animated.View
          style={[
            styles.container,
            { transform: [{ translateY: slideAnim }] },
          ]}
        >
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <View style={styles.headerIconBadge}>
                <Ionicons name="flame" size={22} color="#F59E0B" />
              </View>
              <View>
                <Text style={styles.title}>Daily Check-in</Text>
                <Text style={styles.subtitle}>A local check-in streak with app points</Text>
              </View>
            </View>
            <Pressable
              onPress={onClose}
              style={styles.closeBtn}
              accessibilityRole="button"
              accessibilityLabel="Close"
            >
              <Ionicons name="close" size={22} color="#94A3B8" />
            </Pressable>
          </View>

          {/* Streak Metrics Dashboard */}
          <View style={styles.statsRow}>
            <View style={styles.statBox}>
              <View style={styles.statIconRow}>
                <Ionicons name="flame" size={14} color="#F59E0B" />
                <Text style={styles.statLabel}>Check-in streak</Text>
              </View>
              <Text style={styles.statVal}>{streakData.currentStreak} Days</Text>
            </View>

            <View style={styles.statBox}>
              <View style={styles.statIconRow}>
                <Ionicons name="trophy" size={14} color="#10B981" />
                <Text style={styles.statLabel}>Best Record</Text>
              </View>
              <Text style={styles.statVal}>{streakData.bestStreak} Days</Text>
            </View>

            <View style={styles.statBox}>
              <View style={styles.statIconRow}>
                <Ionicons name="flash" size={14} color="#38BDF8" />
                <Text style={styles.statLabel}>App points</Text>
              </View>
              <Text style={styles.statVal}>{streakData.totalXp} XP</Text>
            </View>
          </View>

          {/* Interactive Wheel Canvas */}
          <View style={styles.wheelWrapper}>
            {/* Top Pointer Ticker Arrow */}
            <View style={styles.tickerArrow}>
              <Ionicons name="triangle" size={22} color="#FBBF24" style={{ transform: [{ rotate: "180deg" }] }} />
            </View>

            {/* Rotating Wheel Disc */}
            <Animated.View
              style={[
                styles.wheelDisc,
                { transform: [{ rotate: spinInterpolation }] },
              ]}
            >
              {segments.map((seg, idx) => {
                const angle = (360 / segments.length) * idx;
                return (
                  <View
                    key={seg.id}
                    style={[
                      styles.wheelSegment,
                      {
                        transform: [
                          { rotate: `${angle}deg` },
                          { translateY: -70 },
                        ],
                      },
                    ]}
                  >
                    <Ionicons name={seg.icon as any} size={18} color={seg.color} />
                    <Text style={[styles.segmentLabel, { color: seg.color }]}>
                      {seg.label}
                    </Text>
                  </View>
                );
              })}

              {/* Center Hub */}
              <View style={styles.centerHub}>
                <Ionicons name="sparkles" size={18} color="#FBBF24" />
              </View>
            </Animated.View>
          </View>

          {/* Result Alert / Celebration Box */}
          {winningSegment && (
            <View style={[styles.rewardBanner, { borderColor: winningSegment.color }]}>
              <Ionicons name="gift-outline" size={20} color={winningSegment.color} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.rewardBannerTitle, { color: winningSegment.color }]}>
                  {winningSegment.value} added
                </Text>
                <Text style={styles.rewardBannerSubtitle}>
                  Saved locally on this device for this account.
                </Text>
              </View>
            </View>
          )}

          {spinError && <Text style={styles.spinError}>{spinError}</Text>}

          {/* Spin Trigger Button */}
          <Pressable
            style={[
              styles.spinButton,
              isSpinning && styles.spinButtonDisabled,
              (!canSpin || !ready) && styles.spinButtonClaimed,
            ]}
            onPress={handleSpin}
            disabled={isSpinning || !canSpin || !ready}
            accessibilityRole="button"
            accessibilityLabel={isSpinning ? "Spinning wheel" : !ready ? "Loading check-in status" : canSpin ? "Record today's check-in and award app points" : "Check-in already recorded today"}
          >
            <Ionicons
              name={isSpinning ? "sync" : canSpin ? "sparkles" : "checkmark-circle"}
              size={18}
              color="#000000"
            />
            <Text style={styles.spinButtonText}>
              {isSpinning
                ? "Recording check-in..."
                : !ready
                ? "Loading check-in status..."
                : canSpin
                ? "RECORD TODAY'S CHECK-IN"
                : "CHECK IN TOMORROW"}
            </Text>
          </Pressable>
        </Animated.View>

        {/* Celebration Particle Engine overlay */}
        <CelebrationParticleEngine
          visible={showCelebration}
          onDismiss={() => setShowCelebration(false)}
          title="CHECK-IN POINTS ADDED"
          subtitle="Daily app check-in"
          rewardText={winningSegment?.value}
        />
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0, 0, 0, 0.78)",
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  container: {
    backgroundColor: "#0B0F19",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.12)",
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: Platform.OS === "ios" ? 36 : 24,
    alignItems: "center",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    width: "100%",
    marginBottom: 16,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  headerIconBadge: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "rgba(245, 158, 11, 0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 16,
    fontWeight: "700",
    color: "#F8FAFC",
  },
  subtitle: {
    fontSize: 12,
    color: "#94A3B8",
    marginTop: 2,
  },
  closeBtn: {
    padding: 6,
    borderRadius: 8,
    backgroundColor: "rgba(255, 255, 255, 0.05)",
  },
  statsRow: {
    flexDirection: "row",
    gap: 8,
    width: "100%",
    marginBottom: 18,
  },
  statBox: {
    flex: 1,
    backgroundColor: "rgba(255, 255, 255, 0.04)",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    padding: 10,
    alignItems: "center",
  },
  statIconRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 9,
    fontWeight: "700",
    color: "#94A3B8",
  },
  statVal: {
    fontSize: 13,
    fontWeight: "800",
    color: "#F8FAFC",
  },
  wheelWrapper: {
    width: 250,
    height: 250,
    alignItems: "center",
    justifyContent: "center",
    marginVertical: 10,
    position: "relative",
  },
  tickerArrow: {
    position: "absolute",
    top: -12,
    zIndex: 10,
  },
  wheelDisc: {
    width: 230,
    height: 230,
    borderRadius: 115,
    borderWidth: 4,
    borderColor: "#FBBF24",
    backgroundColor: "#070B14",
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
    shadowColor: "#F59E0B",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 8,
  },
  wheelSegment: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
    width: 70,
  },
  segmentLabel: {
    fontSize: 11,
    fontWeight: "800",
    marginTop: 2,
  },
  centerHub: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: "#161D32",
    borderWidth: 2,
    borderColor: "#FBBF24",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 5,
  },
  rewardBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderWidth: 1.5,
    borderRadius: 14,
    padding: 12,
    width: "100%",
    marginTop: 10,
  },
  rewardBannerTitle: {
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  rewardBannerSubtitle: {
    fontSize: 11,
    color: "#94A3B8",
    marginTop: 1,
  },
  spinError: {
    width: "100%",
    color: "#FCA5A5",
    fontSize: 12,
    lineHeight: 17,
    textAlign: "center",
    marginTop: 10,
  },
  spinButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    width: "100%",
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: "#FBBF24",
    marginTop: 16,
  },
  spinButtonDisabled: {
    opacity: 0.6,
  },
  spinButtonClaimed: {
    backgroundColor: "#334155",
  },
  spinButtonText: {
    fontSize: 13,
    fontWeight: "800",
    color: "#000000",
    letterSpacing: 0.5,
  },
});
