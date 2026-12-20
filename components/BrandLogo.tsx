import React, { useMemo } from "react";
import { View, Text, StyleSheet, Image } from "react-native";
import { ThemeColors, useTheme } from "@/constants/theme";

interface BrandLogoProps {
  size?: "sm" | "md" | "lg" | "xl";
  showText?: boolean;
}

const SIZES = {
  sm: { box: 40, radius: 12, fontSize: 16, halo: 48 },
  md: { box: 56, radius: 16, fontSize: 22, halo: 66 },
  lg: { box: 84, radius: 24, fontSize: 30, halo: 98 },
  xl: { box: 108, radius: 30, fontSize: 38, halo: 124 }
};

export function BrandLogo({ size = "md", showText = false }: BrandLogoProps) {
  const { colors, isLight } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors, isLight]);
  const dim = SIZES[size] || SIZES.md;

  return (
    <View style={styles.container}>
      {/* Outer Holographic Glow Halo */}
      <View
        style={[
          styles.outerHalo,
          {
            width: dim.halo,
            height: dim.halo,
            borderRadius: dim.radius + 6
          }
        ]}
      >
        <Image
          source={require("@/assets/financeos-logo.png")}
          style={[
            styles.logoImage,
            {
              width: dim.box,
              height: dim.box,
              borderRadius: dim.radius
            }
          ]}
          resizeMode="cover"
        />
      </View>

      {showText && (
        <View style={styles.textWrapper}>
          <View style={styles.brandTitleRow}>
            <Text style={styles.brandTitleBlue}>FINANCE</Text>
            <Text style={styles.brandTitleGreen}>OS</Text>
          </View>
          <Text style={styles.brandTagline}>SOVEREIGN WEALTH & COMMAND</Text>
        </View>
      )}
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    container: {
      alignItems: "center",
      justifyContent: "center"
    },
    outerHalo: {
      backgroundColor: "rgba(16, 185, 129, 0.12)",
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1.5,
      borderColor: "rgba(16, 185, 129, 0.35)",
      shadowColor: "#10B981",
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.4,
      shadowRadius: 14,
      elevation: 10
    },
    logoImage: {
      borderWidth: 1,
      borderColor: colors.borderStrong
    },
    textWrapper: {
      marginTop: 14,
      alignItems: "center"
    },
    brandTitleRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4
    },
    brandTitleBlue: {
      fontSize: 24,
      fontWeight: "900",
      color: colors.primary,
      letterSpacing: 2
    },
    brandTitleGreen: {
      fontSize: 24,
      fontWeight: "900",
      color: colors.green,
      letterSpacing: 2
    },
    brandTagline: {
      fontSize: 10,
      fontWeight: "800",
      color: colors.secondary,
      letterSpacing: 2.2,
      marginTop: 4
    }
  });
