import { useMemo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { ThemeColors, useTheme } from "@/constants/theme";
import { BrandLogo } from "@/components/BrandLogo";
import { supabase } from "@/lib/supabase";

export default function Auth() {
  const { colors, isLight } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors, isLight]);
  return (
    <View style={s.screen}>
      {/* Top Ambient Glow Pill */}
      <View style={s.glowPill}>
        <View style={s.pulseDot} />
        <Text style={s.glowPillText}>A clearer view of your money</Text>
      </View>

      <View style={s.heroSection}>
        <BrandLogo size="xl" showText={true} />
        <Text style={s.title}>Know Your Wealth.</Text>
        <Text style={s.subtitle}>
          Track what you own, owe, invest, and save—all in one place.
        </Text>
      </View>

      {/* Action Buttons */}
      <View style={s.actionSection}>
        <Pressable
          style={({ pressed }) => [s.primary, pressed && s.primaryPressed]}
          onPress={() =>
            supabase
              ? router.push("/auth/login")
              : router.replace("/(tabs)/home")
          }
          accessibilityRole="button"
          accessibilityLabel={
            supabase
              ? "Sign in to FinanceOS"
              : "Enter the FinanceOS dashboard"
          }
        >
          <Text style={s.primaryText}>
            {supabase ? "Sign In to FinanceOS" : "Enter FinanceOS Dashboard"}
          </Text>
        </Pressable>

        {supabase ? (
          <Pressable
            style={({ pressed }) => [s.secondary, pressed && s.secondaryPressed]}
            onPress={() => router.push("/auth/signup")}
            accessibilityRole="button"
            accessibilityLabel="Create a FinanceOS account"
          >
            <Text style={s.secondaryText}>Create Account</Text>
          </Pressable>
        ) : null}
      </View>

      {/* Security Footer Badge */}
      <View style={s.footerBadge}>
        <Text style={s.footerText}>Your finances, organized in one place</Text>
      </View>
    </View>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: 28,
    paddingVertical: 50,
    justifyContent: "space-between",
    alignItems: "stretch"
  },
  glowPill: {
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.surfaceBlue,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "rgba(26, 86, 219, 0.2)",
    marginTop: 10
  },
  pulseDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.red
  },
  glowPillText: {
    fontSize: 12,
    fontWeight: "800",
    color: colors.primary,
    letterSpacing: 0.5
  },
  heroSection: {
    alignItems: "center",
    marginVertical: "auto"
  },
  title: {
    textAlign: "center",
    fontSize: 34,
    fontWeight: "900",
    color: colors.text,
    letterSpacing: -0.5,
    marginTop: 20
  },
  subtitle: {
    textAlign: "center",
    fontSize: 14,
    color: colors.secondary,
    lineHeight: 22,
    marginTop: 10,
    paddingHorizontal: 10
  },
  actionSection: {
    gap: 12,
    marginBottom: 20
  },
  primary: {
    height: 56,
    borderRadius: 16,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 6
  },
  primaryPressed: {
    backgroundColor: colors.primaryDeep,
    transform: [{ scale: 0.98 }]
  },
  primaryText: {
    color: colors.onPrimary,
    fontWeight: "900",
    fontSize: 16,
    letterSpacing: 0.5
  },
  secondary: {
    height: 56,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.card,
    alignItems: "center",
    justifyContent: "center"
  },
  secondaryPressed: {
    backgroundColor: colors.backgroundElevated,
    transform: [{ scale: 0.98 }]
  },
  secondaryText: {
    color: colors.text,
    fontWeight: "900",
    fontSize: 16
  },
  footerBadge: {
    alignItems: "center"
  },
  footerText: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.muted,
    letterSpacing: 0.4
  }
});
