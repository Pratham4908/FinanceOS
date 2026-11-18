import React, { useEffect, useRef, useState } from "react";
import {
  AccessibilityInfo,
  Animated,
  Platform,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { BrandLogo } from "./BrandLogo";

interface LogoRevealProps {
  onFinish?: () => void;
  duration?: number;
}

const USE_NATIVE_DRIVER = Platform.OS !== "web";

export function LogoReveal({ onFinish, duration = 950 }: LogoRevealProps) {
  const [reduceMotion, setReduceMotion] = useState(false);
  const opacity = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.85)).current;
  const wordmarkOpacity = useRef(new Animated.Value(0)).current;
  const glow = useRef(new Animated.Value(0)).current;
  const onFinishRef = useRef(onFinish);
  const finishedRef = useRef(false);

  useEffect(() => {
    onFinishRef.current = onFinish;
  }, [onFinish]);

  useEffect(() => {
    let active = true;
    void AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (!active) return;
        setReduceMotion(enabled);
        if (enabled && !finishedRef.current) {
          finishedRef.current = true;
          opacity.setValue(1);
          scale.setValue(1);
          wordmarkOpacity.setValue(1);
          onFinishRef.current?.();
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [opacity, scale, wordmarkOpacity]);

  useEffect(() => {
    if (reduceMotion) return;

    let timer: ReturnType<typeof setTimeout> | null = null;
    const anim = Animated.sequence([
      // 1. Logo fades in & scales gently
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 1,
          duration: Math.round(duration * 0.45),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.spring(scale, {
          toValue: 1,
          friction: 6,
          tension: 40,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(glow, {
          toValue: 1,
          duration: Math.round(duration * 0.5),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
      // 2. Wordmark emerges
      Animated.timing(wordmarkOpacity, {
        toValue: 1,
        duration: Math.round(duration * 0.35),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]);

    anim.start(() => {
      if (finishedRef.current) return;
      timer = setTimeout(() => {
        if (!finishedRef.current) {
          finishedRef.current = true;
          onFinishRef.current?.();
        }
      }, 200);
    });

    // Guarantee completion even if web tab is throttled/backgrounded.
    const safetyTimer = setTimeout(() => {
      if (!finishedRef.current) {
        finishedRef.current = true;
        onFinishRef.current?.();
      }
    }, duration + 800);

    return () => {
      anim.stop();
      if (timer) clearTimeout(timer);
      clearTimeout(safetyTimer);
    };
  }, [duration, opacity, scale, wordmarkOpacity, glow, reduceMotion]);

  return (
    <View style={s.container}>
      <Animated.View
        style={[
          s.logoWrap,
          {
            opacity,
            transform: [{ scale }],
          },
        ]}
      >
        <BrandLogo size="lg" />
      </Animated.View>

      <Animated.View style={[s.wordmarkWrap, { opacity: wordmarkOpacity }]}>
        <Text style={s.title}>FinancesOS</Text>
        <Text style={s.subtitle}>INTELLIGENT WEALTH LEDGER</Text>
      </Animated.View>
    </View>
  );
}

const s = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  logoWrap: {
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  wordmarkWrap: {
    alignItems: "center",
  },
  title: {
    fontSize: 26,
    fontWeight: "900",
    color: "#FFFFFF",
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 10,
    fontWeight: "800",
    color: "#10B981",
    letterSpacing: 2.2,
    marginTop: 4,
  },
});
