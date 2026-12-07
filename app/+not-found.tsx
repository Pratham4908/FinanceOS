import React, { useMemo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { ThemeColors, useTheme } from "@/constants/theme";

export default function NotFoundScreen() {
  const { colors } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors]);

  return (
    <View style={s.screen}>
      <View style={s.card}>
        <View style={s.iconWrap}>
          <Ionicons name="compass-outline" size={34} color={colors.primary} />
        </View>
        <Text style={s.title}>Page Not Found</Text>
        <Text style={s.subtitle}>
          The screen you requested does not exist or has been retired. Return to
          your FinanceOS dashboard to continue.
        </Text>
        <Pressable
          style={({ pressed }) => [s.primaryBtn, pressed && s.pressed]}
          onPress={() => router.replace("/(tabs)/home")}
          accessibilityRole="button"
          accessibilityLabel="Go to FinanceOS dashboard"
        >
          <Ionicons name="home-outline" size={18} color={colors.onPrimary} />
          <Text style={s.primaryText}>Return to Dashboard</Text>
        </Pressable>
      </View>
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: colors.background,
      alignItems: "center",
      justifyContent: "center",
      padding: 24,
    },
    card: {
      width: "100%",
      maxWidth: 420,
      backgroundColor: colors.card,
      borderRadius: 20,
      padding: 26,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: "center",
    },
    iconWrap: {
      width: 64,
      height: 64,
      borderRadius: 32,
      backgroundColor: colors.surfaceBlue,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 16,
    },
    title: {
      fontSize: 22,
      fontWeight: "800",
      color: colors.text,
      marginBottom: 8,
      textAlign: "center",
    },
    subtitle: {
      fontSize: 14,
      lineHeight: 20,
      color: colors.secondary,
      textAlign: "center",
      marginBottom: 22,
    },
    primaryBtn: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
      backgroundColor: colors.primary,
      paddingVertical: 12,
      paddingHorizontal: 20,
      borderRadius: 12,
      width: "100%",
    },
    primaryText: {
      color: colors.onPrimary,
      fontSize: 15,
      fontWeight: "700",
    },
    pressed: {
      opacity: 0.85,
    },
  });

