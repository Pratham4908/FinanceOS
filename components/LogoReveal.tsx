import React, { useEffect, useRef, useState } from "react";
import {
  AccessibilityInfo,
  Animated,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { BrandLogo } from "./BrandLogo";

interface LogoRevealProps {
  onFinish?: () => void;
  duration?: number;
}

export function LogoReveal({ onFinish, duration = 950 }: LogoRevealProps) {
  const [reduceMotion, setReduceMotion] = useState(false);
  const opacity = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.85)).current;
  const wordmarkOpacity = useRef(new Animated.Value(0)).current;
  const glow = useRef(new Animated.Value(0)).current;
  const finishTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      setReduceMotion(enabled);
      if (enabled) {
        opacity.setValue(1);
        scale.setValue(1);
        wordmarkOpacity.setValue(1);
        if (onFinish) onFinish();
      }
    });
  }, [onFinish, opacity, scale, wordmarkOpacity]);

  useEffect(() => {
    if (reduceMotion) return;

    const anim = Animated.sequence([
      // 1. Logo fades in & scales gently
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 1,
          duration: Math.round(duration * 0.45),
          useNativeDriver: true,
        }),
        Animated.spring(scale, {
          toValue: 1,
          friction: 6,
          tension: 40,
          useNativeDriver: true,
        }),
        Animated.timing(glow, {
          toValue: 1,
          duration: Math.round(duration * 0.5),
          useNativeDriver: true,
        }),
      ]),
      // 2. Wordmark emerges
      Animated.timing(wordmarkOpacity, {
        toValue: 1,
        duration: Math.round(duration * 0.35),
        useNativeDriver: true,
      }),
    ]);

    anim.start(({ finished }) => {
      if (finished && onFinish) {
        if (finishTimerRef.current) clearTimeout(finishTimerRef.current);
        finishTimerRef.current = setTimeout(onFinish, 200);
      }
    });

    return () => {
      anim.stop();
      if (finishTimerRef.current) {
        clearTimeout(finishTimerRef.current);
        finishTimerRef.current = null;
      }
    };
  }, [duration, onFinish, opacity, scale, wordmarkOpacity, glow, reduceMotion]);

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
        <Text style={s.title}>FinanceOS</Text>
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
