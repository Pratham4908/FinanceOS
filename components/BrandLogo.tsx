import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { colors } from "@/constants/theme";

interface BrandLogoProps {
  size?: "sm" | "md" | "lg" | "xl";
  showText?: boolean;
}

const SIZES = {
  sm: { box: 36, radius: 10, fontSize: 18, dot: 6, stroke: 2 },
  md: { box: 52, radius: 15, fontSize: 26, dot: 8, stroke: 3 },
  lg: { box: 76, radius: 22, fontSize: 38, dot: 11, stroke: 4 },
  xl: { box: 96, radius: 28, fontSize: 48, dot: 14, stroke: 5 }
};

export function BrandLogo({ size = "md", showText = false }: BrandLogoProps) {
  const dim = SIZES[size] || SIZES.md;

  return (
    <View style={styles.container}>
      {/* Outer Glow Halo & Shield */}
      <View
        style={[
          styles.outerHalo,
          {
            width: dim.box + 8,
            height: dim.box + 8,
            borderRadius: dim.radius + 4
          }
        ]}
      >
        <View
          style={[
            styles.box,
            {
              width: dim.box,
              height: dim.box,
              borderRadius: dim.radius
            }
          ]}
        >
          {/* Diagonal Crimson Laser Flare Accent */}
          <View
            style={[
              styles.crimsonFlare,
              {
                width: dim.box * 0.75,
                height: dim.stroke * 1.8,
                borderRadius: dim.stroke
              }
            ]}
          />

          {/* Electric Blue Foundation Ring */}
          <View
            style={[
              styles.blueInnerRing,
              {
                borderRadius: dim.radius - 2
              }
            ]}
          />

          {/* Monogram / Emblem */}
          <View style={styles.centerGlyph}>
            <Text
              style={[
                styles.monogramF,
                {
                  fontSize: dim.fontSize,
                  lineHeight: dim.fontSize * 1.1
                }
              ]}
            >
              F
            </Text>
            {/* Crimson Ruby Pulse Orb */}
            <View
              style={[
                styles.rubyOrb,
                {
                  width: dim.dot,
                  height: dim.dot,
                  borderRadius: dim.dot / 2,
                  right: -dim.dot * 0.4,
                  top: dim.fontSize * 0.12
                }
              ]}
            />
          </View>
        </View>
      </View>

      {showText && (
        <View style={styles.textWrapper}>
          <View style={styles.brandTitleRow}>
            <Text style={styles.brandTitleBlue}>FINANCE</Text>
            <Text style={styles.brandTitleRed}>OS</Text>
          </View>
          <Text style={styles.brandTagline}>COMMAND & INTELLIGENCE</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center"
  },
  outerHalo: {
    backgroundColor: "rgba(26, 86, 219, 0.12)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(220, 38, 38, 0.25)"
  },
  box: {
    backgroundColor: colors.deepBlue,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    position: "relative",
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 8,
    borderWidth: 1.5,
    borderColor: "rgba(26, 86, 219, 0.6)"
  },
  crimsonFlare: {
    position: "absolute",
    top: 6,
    right: -4,
    backgroundColor: colors.red,
    transform: [{ rotate: "42deg" }],
    opacity: 0.9,
    shadowColor: colors.crimson,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 6,
    elevation: 4
  },
  blueInnerRing: {
    ...StyleSheet.absoluteFillObject,
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.12)"
  },
  centerGlyph: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    position: "relative"
  },
  monogramF: {
    fontWeight: "900",
    color: "#FFFFFF",
    letterSpacing: -1
  },
  rubyOrb: {
    position: "absolute",
    backgroundColor: colors.red,
    borderWidth: 1.5,
    borderColor: "#FFFFFF",
    shadowColor: colors.crimson,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.9,
    shadowRadius: 4,
    elevation: 6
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
    fontSize: 22,
    fontWeight: "900",
    color: colors.primary,
    letterSpacing: 3
  },
  brandTitleRed: {
    fontSize: 22,
    fontWeight: "900",
    color: colors.red,
    letterSpacing: 3
  },
  brandTagline: {
    fontSize: 10,
    fontWeight: "800",
    color: colors.secondary,
    letterSpacing: 2.5,
    marginTop: 4
  }
});
