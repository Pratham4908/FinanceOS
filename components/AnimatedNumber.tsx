import React, { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated, StyleSheet, Text, TextStyle } from "react-native";
import { formatCurrency, formatINR } from "@/lib/finance";

interface AnimatedNumberProps {
  value: number;
  hide?: boolean;
  style?: TextStyle | TextStyle[];
  formatter?: (val: number, hide?: boolean) => string;
  duration?: number;
}

export function AnimatedNumber({
  value,
  hide = false,
  style,
  formatter = formatCurrency,
  duration = 400,
}: AnimatedNumberProps) {
  const [displayValue, setDisplayValue] = useState(value);
  const animValue = useRef(new Animated.Value(value)).current;
  const prevValue = useRef(value);
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion);
  }, []);

  useEffect(() => {
    if (reduceMotion || hide) {
      setDisplayValue(value);
      prevValue.current = value;
      return;
    }

    if (prevValue.current === value) return;

    const fromVal = prevValue.current;
    const toVal = value;
    prevValue.current = value;

    animValue.setValue(fromVal);
    const listenerId = animValue.addListener(({ value: curr }) => {
      setDisplayValue(Math.round(curr));
    });

    Animated.timing(animValue, {
      toValue: toVal,
      duration,
      useNativeDriver: false,
    }).start(() => {
      setDisplayValue(toVal);
      animValue.removeListener(listenerId);
    });

    return () => {
      animValue.removeListener(listenerId);
    };
  }, [value, hide, reduceMotion, duration, animValue]);

  return (
    <Text style={style}>
      {formatter(displayValue, hide)}
    </Text>
  );
}
