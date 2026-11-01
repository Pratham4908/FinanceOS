import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Haptics from "expo-haptics";
import { Ionicons } from "@expo/vector-icons";

export type CardThemeId =
  | "emerald"
  | "titanium"
  | "gold"
  | "amethyst"
  | "cyber"
  | "rosegold";

export interface CardThemeConfig {
  id: CardThemeId;
  name: string;
  subtitle: string;
  primaryColor: string;
  secondaryColor: string;
  borderColor: string;
  accentGlow: string;
  chipColor: string;
  textColor: string;
  icon: keyof typeof Ionicons.glyphMap;
}

export const CARD_THEMES: Record<CardThemeId, CardThemeConfig> = {
  emerald: {
    id: "emerald",
    name: "Emerald Sovereign",
    subtitle: "Signature luxury wealth finish",
    primaryColor: "#064E3B",
    secondaryColor: "#047857",
    borderColor: "rgba(52, 211, 153, 0.45)",
    accentGlow: "rgba(16, 185, 129, 0.25)",
    chipColor: "#FBBF24",
    textColor: "#ECFDF5",
    icon: "diamond-outline",
  },
  titanium: {
    id: "titanium",
    name: "Obsidian Titanium",
    subtitle: "High-roller matte black stealth",
    primaryColor: "#0F172A",
    secondaryColor: "#1E293B",
    borderColor: "rgba(148, 163, 184, 0.4)",
    accentGlow: "rgba(255, 255, 255, 0.12)",
    chipColor: "#E2E8F0",
    textColor: "#F8FAFC",
    icon: "shield-checkmark-outline",
  },
  gold: {
    id: "gold",
    name: "Imperial Aurum",
    subtitle: "Polished royal gold luster",
    primaryColor: "#78350F",
    secondaryColor: "#B45309",
    borderColor: "rgba(251, 191, 36, 0.55)",
    accentGlow: "rgba(245, 158, 11, 0.25)",
    chipColor: "#FEF08A",
    textColor: "#FEF3C7",
    icon: "trophy-outline",
  },
  amethyst: {
    id: "amethyst",
    name: "Royal Amethyst",
    subtitle: "Executive violet neon prestige",
    primaryColor: "#3B0764",
    secondaryColor: "#6B21A8",
    borderColor: "rgba(192, 132, 252, 0.5)",
    accentGlow: "rgba(168, 85, 247, 0.25)",
    chipColor: "#F472B6",
    textColor: "#FAF5FF",
    icon: "sparkles-outline",
  },
  cyber: {
    id: "cyber",
    name: "Cyber Matrix",
    subtitle: "High-velocity fintech neon",
    primaryColor: "#052e16",
    secondaryColor: "#14532d",
    borderColor: "rgba(163, 230, 53, 0.5)",
    accentGlow: "rgba(132, 204, 22, 0.25)",
    chipColor: "#A3E635",
    textColor: "#F7FEE7",
    icon: "flash-outline",
  },
  rosegold: {
    id: "rosegold",
    name: "Rose Gold Royale",
    subtitle: "Warm champagne jewelry shine",
    primaryColor: "#701A75",
    secondaryColor: "#9D174D",
    borderColor: "rgba(251, 113, 133, 0.5)",
    accentGlow: "rgba(244, 63, 94, 0.25)",
    chipColor: "#FDE047",
    textColor: "#FFF1F2",
    icon: "heart-outline",
  },
};

export interface CardThemeSelectorModalProps {
  visible: boolean;
  cardIdentifier: string; // e.g. "Dutch Bangla Bank" or full card number
  currentTheme: CardThemeId;
  bankName: string;
  cardNumberMasked: string;
  cardType?: string;
  balanceFormatted?: string;
  onClose: () => void;
  onSelectTheme: (newTheme: CardThemeId) => void;
}

export function CardThemeSelectorModal({
  visible,
  cardIdentifier,
  currentTheme,
  bankName,
  cardNumberMasked,
  cardType = "VISA",
  balanceFormatted = "₹7,626",
  onClose,
  onSelectTheme,
}: CardThemeSelectorModalProps) {
  const [selected, setSelected] = useState<CardThemeId>(currentTheme);
  const slideAnim = useRef(new Animated.Value(300)).current;
  const shimmerAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      setSelected(currentTheme);
      Animated.spring(slideAnim, {
        toValue: 0,
        friction: 8,
        tension: 40,
        useNativeDriver: Platform.OS !== "web",
      }).start();

      // Shimmer loop
      Animated.loop(
        Animated.sequence([
          Animated.timing(shimmerAnim, {
            toValue: 1,
            duration: 2200,
            useNativeDriver: Platform.OS !== "web",
          }),
          Animated.delay(800),
        ])
      ).start();
    } else {
      slideAnim.setValue(300);
      shimmerAnim.setValue(0);
    }
  }, [visible, currentTheme, slideAnim, shimmerAnim]);

  const handlePick = (themeId: CardThemeId) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelected(themeId);
  };

  const handleApply = async () => {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    try {
      await AsyncStorage.setItem(`card_skin_${cardIdentifier}`, selected);
    } catch {}
    onSelectTheme(selected);
    onClose();
  };

  const currentConfig = CARD_THEMES[selected] || CARD_THEMES.emerald;

  const shimmerTranslate = shimmerAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-180, 320],
  });

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <Pressable style={styles.backdropTap} onPress={onClose} />

        <Animated.View
          style={[
            styles.sheet,
            { transform: [{ translateY: slideAnim }] },
          ]}
        >
          {/* Header Bar */}
          <View style={styles.sheetHeader}>
            <View>
              <Text style={styles.sheetTitle}>Card Skin Studio</Text>
              <Text style={styles.sheetSubtitle}>
                Customize metallic luster for {bankName}
              </Text>
            </View>
            <Pressable style={styles.closeBtn} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close Card Skin Studio">
              <Ionicons name="close" size={20} color="#94A3B8" />
            </Pressable>
          </View>

          {/* Live Card Preview */}
          <View style={styles.previewContainer}>
            <View
              style={[
                styles.previewCard,
                {
                  backgroundColor: currentConfig.primaryColor,
                  borderColor: currentConfig.borderColor,
                },
              ]}
            >
              {/* Shimmer metallic streak */}
              <Animated.View
                style={[
                  styles.shimmerStreak,
                  {
                    transform: [{ translateX: shimmerTranslate }, { rotate: "25deg" }],
                  },
                ]}
              />

              {/* Preview Card Top Row */}
              <View style={styles.previewTopRow}>
                <Text style={styles.previewBankName}>{bankName}</Text>
                <Ionicons name="wifi" size={14} color="rgba(255, 255, 255, 0.75)" />
              </View>

              {/* Preview Card Chip */}
              <View style={styles.previewChipRow}>
                <Ionicons
                  name="hardware-chip"
                  size={20}
                  color={currentConfig.chipColor}
                />
                <View
                  style={[
                    styles.themeTag,
                    { backgroundColor: currentConfig.accentGlow },
                  ]}
                >
                  <Ionicons
                    name={currentConfig.icon}
                    size={11}
                    color={currentConfig.textColor}
                  />
                  <Text
                    style={[
                      styles.themeTagText,
                      { color: currentConfig.textColor },
                    ]}
                  >
                    {currentConfig.name}
                  </Text>
                </View>
              </View>

              {/* Preview Card Balance */}
              <View style={styles.previewBalanceBox}>
                <Text style={styles.previewBalanceLabel}>CURRENT BALANCE</Text>
                <Text style={styles.previewBalanceValue}>{balanceFormatted}</Text>
              </View>

              {/* Preview Card Bottom Row */}
              <View style={styles.previewBottomRow}>
                <Text style={styles.previewCardNumber}>{cardNumberMasked}</Text>
                <Text style={styles.previewCardType}>{cardType}</Text>
              </View>
            </View>
          </View>

          {/* Palette Swatches List */}
          <ScrollView
            style={styles.optionsList}
            contentContainerStyle={styles.optionsListContent}
            showsVerticalScrollIndicator={false}
          >
            {(Object.keys(CARD_THEMES) as CardThemeId[]).map((themeId) => {
              const theme = CARD_THEMES[themeId];
              const isSelected = selected === themeId;

              return (
                <Pressable
                  key={themeId}
                  accessibilityRole="button"
                  accessibilityLabel={`Select ${theme.name} skin: ${theme.subtitle}`}
                  accessibilityState={{ selected: isSelected }}
                  style={[
                    styles.optionItem,
                    isSelected && styles.optionItemSelected,
                  ]}
                  onPress={() => handlePick(themeId)}
                >
                  {/* Swatch color bubble */}
                  <View
                    style={[
                      styles.swatchBubble,
                      {
                        backgroundColor: theme.primaryColor,
                        borderColor: theme.borderColor,
                      },
                    ]}
                  >
                    <Ionicons
                      name={theme.icon}
                      size={16}
                      color={theme.chipColor}
                    />
                  </View>

                  {/* Theme Info */}
                  <View style={styles.optionInfo}>
                    <Text
                      style={[
                        styles.optionName,
                        isSelected && { color: "#34D399" },
                      ]}
                    >
                      {theme.name}
                    </Text>
                    <Text style={styles.optionSubtitle}>{theme.subtitle}</Text>
                  </View>

                  {/* Selection Radio Indicator */}
                  <View
                    style={[
                      styles.radioCircle,
                      isSelected && styles.radioCircleActive,
                    ]}
                  >
                    {isSelected && (
                      <View style={styles.radioDot} />
                    )}
                  </View>
                </Pressable>
              );
            })}
          </ScrollView>

          {/* Action Button */}
          <View style={styles.footer}>
            <Pressable style={styles.applyBtn} onPress={handleApply} accessibilityRole="button" accessibilityLabel="Apply Card Skin">
              <Ionicons name="sparkles" size={17} color="#042F2E" />
              <Text style={styles.applyBtnText}>Apply Card Skin</Text>
            </Pressable>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.75)",
    justifyContent: "flex-end",
  },
  backdropTap: {
    flex: 1,
  },
  sheet: {
    backgroundColor: "#0F172A",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    borderColor: "rgba(52, 211, 153, 0.25)",
    paddingTop: 18,
    paddingHorizontal: 20,
    paddingBottom: 28,
    maxHeight: "85%",
  },
  sheetHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  sheetTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#F8FAFC",
    letterSpacing: 0.3,
  },
  sheetSubtitle: {
    fontSize: 12,
    fontWeight: "500",
    color: "#94A3B8",
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    alignItems: "center",
    justifyContent: "center",
  },

  // Live Card Preview
  previewContainer: {
    alignItems: "center",
    marginBottom: 16,
  },
  previewCard: {
    width: "100%",
    height: 156,
    borderRadius: 18,
    borderWidth: 1.5,
    padding: 16,
    justifyContent: "space-between",
    overflow: "hidden",
    elevation: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
  },
  shimmerStreak: {
    position: "absolute",
    top: -50,
    bottom: -50,
    width: 60,
    backgroundColor: "rgba(255, 255, 255, 0.14)",
  },
  previewTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  previewBankName: {
    fontSize: 13,
    fontWeight: "700",
    color: "#FFFFFF",
    letterSpacing: 0.4,
  },
  previewChipRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  themeTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  themeTagText: {
    fontSize: 10,
    fontWeight: "700",
  },
  previewBalanceBox: {
    marginVertical: 2,
  },
  previewBalanceLabel: {
    fontSize: 8.5,
    fontWeight: "700",
    color: "rgba(255, 255, 255, 0.7)",
    letterSpacing: 0.5,
  },
  previewBalanceValue: {
    fontSize: 19,
    fontWeight: "900",
    color: "#FFFFFF",
    letterSpacing: 0.5,
    marginTop: 1,
  },
  previewBottomRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  previewCardNumber: {
    fontSize: 12,
    fontWeight: "700",
    color: "rgba(255, 255, 255, 0.9)",
    letterSpacing: 1.2,
  },
  previewCardType: {
    fontSize: 12,
    fontWeight: "900",
    fontStyle: "italic",
    color: "#FFFFFF",
  },

  // Options List
  optionsList: {
    maxHeight: 220,
    marginBottom: 16,
  },
  optionsListContent: {
    gap: 8,
  },
  optionItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.04)",
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
  },
  optionItemSelected: {
    backgroundColor: "rgba(16, 185, 129, 0.12)",
    borderColor: "rgba(52, 211, 153, 0.5)",
  },
  swatchBubble: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  optionInfo: {
    flex: 1,
  },
  optionName: {
    fontSize: 14,
    fontWeight: "700",
    color: "#F1F5F9",
  },
  optionSubtitle: {
    fontSize: 11,
    fontWeight: "500",
    color: "#94A3B8",
    marginTop: 2,
  },
  radioCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: "#475569",
    alignItems: "center",
    justifyContent: "center",
  },
  radioCircleActive: {
    borderColor: "#34D399",
    backgroundColor: "rgba(16, 185, 129, 0.2)",
  },
  radioDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#34D399",
  },

  // Footer
  footer: {
    paddingTop: 8,
  },
  applyBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#10B981",
    paddingVertical: 14,
    borderRadius: 16,
    gap: 8,
    elevation: 4,
  },
  applyBtnText: {
    fontSize: 15,
    fontWeight: "800",
    color: "#042F2E",
    letterSpacing: 0.3,
  },
});

