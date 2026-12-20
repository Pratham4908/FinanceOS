import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  Easing,
  PanResponder,
  Platform,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { ThemeColors, useTheme } from "@/constants/theme";
import { triggerHaptic } from "@/lib/haptics";

export interface MagneticPullRefreshProps {
  onRefresh: () => Promise<void>;
  children: React.ReactNode;
  refreshing?: boolean;
}

const PULL_THRESHOLD = 80;
const MAX_PULL = 130;

export function MagneticPullRefresh({
  onRefresh,
  children,
  refreshing = false,
}: MagneticPullRefreshProps) {
  const { colors } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors]);
  const [_isPulling, setIsPulling] = useState(false);
  const [isRefreshingInternal, setIsRefreshingInternal] = useState(false);
  const isRefreshingRef = useRef(false);
  const [statusMessage, setStatusMessage] = useState("Pull down to sync...");
  const pullAnim = useRef(new Animated.Value(0)).current;
  const spinAnim = useRef(new Animated.Value(0)).current;
  const hasTriggeredSnap = useRef(false);
  const spinLoopRef = useRef<Animated.CompositeAnimation | null>(null);
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  isRefreshingRef.current = isRefreshingInternal || refreshing;

  // Spin animation for magnetic ring during refresh
  const startSpin = () => {
    spinLoopRef.current?.stop();
    spinAnim.setValue(0);
    const loop = Animated.loop(
      Animated.timing(spinAnim, {
        toValue: 1,
        duration: 900,
        easing: Easing.linear,
        useNativeDriver: Platform.OS !== "web",
      })
    );
    spinLoopRef.current = loop;
    loop.start();
  };

  const stopSpin = () => {
    spinLoopRef.current?.stop();
    spinLoopRef.current = null;
    spinAnim.stopAnimation();
    spinAnim.setValue(0);
  };

  useEffect(() => {
    if (refreshing && !isRefreshingInternal) {
      setStatusMessage("Synchronizing...");
      startSpin();
    } else if (!refreshing && !isRefreshingInternal) {
      stopSpin();
    }
  }, [refreshing, isRefreshingInternal]);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
      spinLoopRef.current?.stop();
      pullAnim.stopAnimation();
    };
  }, []);

  const spinInterpolation = spinAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, gestureState) => {
        // Only activate if dragging downward from near the top
        return gestureState.dy > 8 && Math.abs(gestureState.dx) < 16 && !isRefreshingRef.current;
      },
      onPanResponderGrant: () => {
        setIsPulling(true);
        hasTriggeredSnap.current = false;
      },
      onPanResponderMove: (_, gestureState) => {
        if (gestureState.dy <= 0 || isRefreshingRef.current) return;

        // Apply magnetic spring resistance (logarithmic decay)
        const resistance = 0.52;
        const pullDistance = Math.min(MAX_PULL, gestureState.dy * resistance);
        pullAnim.setValue(pullDistance);

        if (pullDistance < 45) {
          setStatusMessage("Pull down to sync...");
        } else if (pullDistance < PULL_THRESHOLD) {
          setStatusMessage("Almost there...");
        } else {
          setStatusMessage("Release to Sync!");
          if (!hasTriggeredSnap.current) {
            hasTriggeredSnap.current = true;
            void triggerHaptic("heavy");
          }
        }
      },
      onPanResponderRelease: async (_, gestureState) => {
        setIsPulling(false);
        const pullDistance = gestureState.dy * 0.52;

        if (pullDistance >= PULL_THRESHOLD && !isRefreshingRef.current) {
          // Snap to refresh position
          isRefreshingRef.current = true;
          setIsRefreshingInternal(true);
          setStatusMessage("Synchronizing balances & SMS...");
          startSpin();

          Animated.spring(pullAnim, {
            toValue: 65,
            friction: 7,
            tension: 40,
            useNativeDriver: false,
          }).start();

          try {
            await onRefresh();
            setStatusMessage("Sync Complete ✨");
            void triggerHaptic("success");
          } catch {
            setStatusMessage("Sync error");
          } finally {
            if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
            resetTimerRef.current = setTimeout(() => {
              stopSpin();
              isRefreshingRef.current = false;
              setIsRefreshingInternal(false);
              Animated.spring(pullAnim, {
                toValue: 0,
                friction: 8,
                tension: 50,
                useNativeDriver: false,
              }).start();
            }, 600);
          }
        } else {
          // Spring back to 0
          Animated.spring(pullAnim, {
            toValue: 0,
            friction: 8,
            tension: 50,
            useNativeDriver: false,
          }).start();
        }
      },
      onPanResponderTerminate: () => {
        setIsPulling(false);
        Animated.spring(pullAnim, {
          toValue: 0,
          friction: 8,
          tension: 50,
          useNativeDriver: false,
        }).start();
      },
    })
  ).current;

  // Ring opacity & scale based on pull progress
  const ringScale = pullAnim.interpolate({
    inputRange: [0, PULL_THRESHOLD, MAX_PULL],
    outputRange: [0.6, 1.15, 1.25],
    extrapolate: "clamp",
  });

  const ringOpacity = pullAnim.interpolate({
    inputRange: [0, 20, PULL_THRESHOLD],
    outputRange: [0, 0.4, 1],
    extrapolate: "clamp",
  });

  const contentTranslateY = pullAnim.interpolate({
    inputRange: [0, MAX_PULL],
    outputRange: [0, MAX_PULL * 0.85],
    extrapolate: "clamp",
  });

  return (
    <View style={s.container} {...panResponder.panHandlers}>
      {/* MAGNETIC PULL INDICATOR OVERLAY */}
      <Animated.View
        style={[
          s.magneticIndicator,
          {
            height: pullAnim,
            opacity: ringOpacity,
          },
        ]}
      >
        <Animated.View
          style={[
            s.ringContainer,
            {
              transform: [
                { scale: ringScale },
                { rotate: isRefreshingInternal ? spinInterpolation : "0deg" },
              ],
            },
          ]}
        >
          <View style={s.magneticAura} />
          <View style={s.magneticRing}>
            <Ionicons
              name={
                isRefreshingInternal
                  ? "sync"
                  : hasTriggeredSnap.current
                  ? "checkmark-circle"
                  : "arrow-down"
              }
              size={18}
              color={hasTriggeredSnap.current ? colors.primary : colors.green}
            />
          </View>
        </Animated.View>

        <Text style={s.statusText}>{statusMessage}</Text>
      </Animated.View>

      {/* PARALLAX SPRING CONTENT */}
      <Animated.View
        style={[
          s.contentWrapper,
          {
            transform: [{ translateY: contentTranslateY }],
          },
        ]}
      >
        {children}
      </Animated.View>
    </View>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  container: {
    flex: 1,
    position: "relative",
  },
  magneticIndicator: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    justifyContent: "center",
    alignItems: "center",
    zIndex: 10,
    overflow: "hidden",
  },
  ringContainer: {
    width: 44,
    height: 44,
    justifyContent: "center",
    alignItems: "center",
    position: "relative",
  },
  magneticAura: {
    position: "absolute",
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.lightGreen,
    borderWidth: 1,
    borderColor: colors.green,
  },
  magneticRing: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.card,
    borderWidth: 2,
    borderColor: colors.green,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: colors.green,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 8,
    elevation: 6,
  },
  statusText: {
    fontSize: 11,
    fontWeight: "800",
    color: colors.green,
    marginTop: 6,
    letterSpacing: 0.3,
  },
  contentWrapper: {
    flex: 1,
  },
});

