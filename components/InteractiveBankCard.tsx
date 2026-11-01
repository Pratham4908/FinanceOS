import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Clipboard from "expo-clipboard";
import * as Haptics from "expo-haptics";
import { Ionicons } from "@expo/vector-icons";
import { formatCurrency } from "@/lib/finance";
import {
  CARD_THEMES,
  CardThemeId,
  CardThemeSelectorModal,
} from "./CardThemeSelectorModal";

export interface InteractiveBankCardProps {
  bankName: string;
  cardType?: "VISA" | "RuPay" | "Mastercard";
  balance: number;
  cardNumberMasked: string; // e.g. "•••• •••• •••• 2025"
  fullAccountNumber?: string; // e.g. "0129 4821 9021 2025"
  securityCode?: string;
  expiry?: string;
  theme?: CardThemeId;
  hideBalances?: boolean;
  onTransferPress?: () => void;
  onThemeChange?: (theme: CardThemeId) => void;
}

export function InteractiveBankCard({
  bankName,
  cardType = "VISA",
  balance,
  cardNumberMasked,
  fullAccountNumber = "4821 9012 3456 2025",
  securityCode = "842",
  expiry = "12/28",
  theme = "emerald",
  hideBalances = false,
  onTransferPress,
  onThemeChange,
}: InteractiveBankCardProps) {
  const [currentTheme, setCurrentTheme] = useState<CardThemeId>(theme);
  const [showThemeModal, setShowThemeModal] = useState(false);
  const [isFlipped, setIsFlipped] = useState(false);
  const [showSecurityCode, setShowCvv] = useState(false);
  const [copied, setCopied] = useState(false);

  const cardIdentifier = fullAccountNumber || bankName;
  const animatedValue = useRef(new Animated.Value(0)).current;

  // Load persisted theme on mount
  useEffect(() => {
    let isMounted = true;
    (async () => {
      try {
        const saved = await AsyncStorage.getItem(`card_skin_${cardIdentifier}`);
        if (saved && saved in CARD_THEMES && isMounted) {
          setCurrentTheme(saved as CardThemeId);
        }
      } catch {}
    })();
    return () => {
      isMounted = false;
    };
  }, [cardIdentifier]);

  const flipCard = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    if (isFlipped) {
      Animated.spring(animatedValue, {
        toValue: 0,
        friction: 8,
        tension: 10,
        useNativeDriver: Platform.OS !== "web",
      }).start();
      setIsFlipped(false);
      setShowCvv(false);
    } else {
      Animated.spring(animatedValue, {
        toValue: 180,
        friction: 8,
        tension: 10,
        useNativeDriver: Platform.OS !== "web",
      }).start();
      setIsFlipped(true);
    }
  };

  const handleCopyAcc = async () => {
    try {
      await Clipboard.setStringAsync(fullAccountNumber.replace(/\s+/g, ""));
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  const toggleSecurityCode = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setShowCvv((prev) => !prev);
  };

  const handleThemeSelected = (newTheme: CardThemeId) => {
    setCurrentTheme(newTheme);
    onThemeChange?.(newTheme);
  };

  // Interpolations for 3D Flip
  const frontInterpolate = animatedValue.interpolate({
    inputRange: [0, 180],
    outputRange: ["0deg", "180deg"],
  });

  const backInterpolate = animatedValue.interpolate({
    inputRange: [0, 180],
    outputRange: ["180deg", "360deg"],
  });

  const frontOpacity = animatedValue.interpolate({
    inputRange: [89, 90],
    outputRange: [1, 0],
  });

  const backOpacity = animatedValue.interpolate({
    inputRange: [89, 90],
    outputRange: [0, 1],
  });

  // Current Theme Config
  const themeConfig = CARD_THEMES[currentTheme] || CARD_THEMES.emerald;
  const chipColor = themeConfig.chipColor;

  return (
    <>
      <View style={styles.cardContainer}>
        {/* ============================================================ */}
        {/* FRONT SIDE                                                   */}
        {/* ============================================================ */}
        <Animated.View
          style={[
            styles.card,
            {
              backgroundColor: themeConfig.primaryColor,
              borderColor: themeConfig.borderColor,
            },
            {
              transform: [{ perspective: 1000 }, { rotateY: frontInterpolate }],
              opacity: frontOpacity,
            },
          ]}
        >
          {/* Background Pressable to trigger flip */}
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={flipCard}
          />

          {/* Holographic Sheen Overlay */}
          <View style={styles.holoSheen} pointerEvents="none" />

          {/* Top Row: Bank name, Palette Studio & Flip buttons */}
          <View style={styles.cardTopRow}>
            <Text style={styles.cardBankName} numberOfLines={1}>
              {bankName}
            </Text>
            <View style={styles.topRightIcons}>
              {/* Card Skin Studio Trigger */}
              <Pressable
                style={styles.palettePill}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Customize card skin"
                onPress={() => {
                  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setShowThemeModal(true);
                }}
              >
                <Ionicons
                  name="color-palette-outline"
                  size={12}
                  color="rgba(255, 255, 255, 0.9)"
                />
                <Text style={styles.palettePillText}>Skin</Text>
              </Pressable>

              <Ionicons name="wifi" size={16} color="rgba(255, 255, 255, 0.75)" />

              {/* Flip Button */}
              <Pressable
                style={styles.flipPill}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Flip card to back"
                onPress={flipCard}
              >
                <Ionicons
                  name="sync-outline"
                  size={11}
                  color="rgba(255, 255, 255, 0.7)"
                />
                <Text style={styles.flipPillText}>Flip</Text>
              </Pressable>
            </View>
          </View>

          {/* Chip */}
          <View style={styles.cardChipRow} pointerEvents="none">
            <Ionicons name="hardware-chip" size={26} color={chipColor} />
          </View>

          {/* Balance Display */}
          <View style={styles.cardBalanceBox} pointerEvents="none">
            <Text style={styles.cardBalanceLabel}>Current balance</Text>
            <Text style={styles.cardBalanceValue}>
              {hideBalances ? "••••••" : formatCurrency(balance, false)}
            </Text>
          </View>

          {/* Bottom Row: Number & Card Network Logo */}
          <View style={styles.cardBottomRow} pointerEvents="none">
            <Text style={styles.cardNumber}>{cardNumberMasked}</Text>
            <Text
              style={[
                styles.cardVisaLogo,
                cardType === "RuPay" && { color: "#FBBF24" },
                cardType === "Mastercard" && { color: "#FB923C" },
              ]}
            >
              {cardType}
            </Text>
          </View>
        </Animated.View>

        {/* ============================================================ */}
        {/* BACK SIDE                                                    */}
        {/* ============================================================ */}
        <Animated.View
          style={[
            styles.card,
            styles.cardBack,
            {
              backgroundColor: themeConfig.secondaryColor,
              borderColor: themeConfig.borderColor,
            },
            {
              transform: [{ perspective: 1000 }, { rotateY: backInterpolate }],
              opacity: backOpacity,
            },
          ]}
        >
          {/* Background Pressable to trigger flip back */}
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={flipCard}
          />

          {/* Magnetic Stripe */}
          <View style={styles.magStripe} pointerEvents="none" />

          <View style={styles.backContent}>
            {/* Account Number & 1-Tap Copy */}
            <View style={styles.accRow}>
              <View style={{ flex: 1 }} pointerEvents="none">
                <Text style={styles.backFieldLabel}>ACCOUNT / CARD NUMBER</Text>
                <Text style={styles.accNumberText}>{fullAccountNumber}</Text>
              </View>
              <Pressable
                style={[styles.copyBtn, copied && styles.copyBtnDone]}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Copy account number"
                onPress={handleCopyAcc}
              >
                <Ionicons
                  name={copied ? "checkmark" : "copy-outline"}
                  size={13}
                  color="#FFFFFF"
                />
                <Text style={styles.copyBtnText}>{copied ? "Copied" : "Copy"}</Text>
              </Pressable>
            </View>

            {/* Signature & CVV */}
            <View style={styles.securityRow}>
              <View style={styles.sigPanel} pointerEvents="none">
                <Text style={styles.sigPanelText}>AUTHORIZED SIGNATURE</Text>
              </View>
              <Pressable
                style={styles.securityCodeBox}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Toggle security code visibility"
                onPress={toggleSecurityCode}
              >
                <Text style={styles.securityCodeLabel}>CVV</Text>
                <Text style={styles.securityCodeValue}>{showSecurityCode ? securityCode : "•••"}</Text>
              </Pressable>
            </View>

            {/* Expiry & Mini Transfer */}
            <View style={styles.backBottomRow}>
              <View pointerEvents="none">
                <Text style={styles.backFieldLabel}>VALID THRU</Text>
                <Text style={styles.expiryValue}>{expiry}</Text>
              </View>
              {onTransferPress && (
                <Pressable
                  style={styles.transferMiniBtn}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel="Transfer funds from this card"
                  onPress={onTransferPress}
                >
                  <Ionicons name="swap-horizontal" size={13} color="#FFFFFF" />
                  <Text style={styles.transferMiniBtnText}>Transfer</Text>
                </Pressable>
              )}
              <Pressable
                style={styles.flipBackHint}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Flip card to front"
                onPress={flipCard}
              >
                <Ionicons
                  name="sync-outline"
                  size={11}
                  color="rgba(255, 255, 255, 0.6)"
                />
                <Text style={styles.flipBackHintText}>Tap to Flip</Text>
              </Pressable>
            </View>
          </View>
        </Animated.View>
      </View>

      {/* Card Theme Studio Modal */}
      <CardThemeSelectorModal
        visible={showThemeModal}
        cardIdentifier={cardIdentifier}
        currentTheme={currentTheme}
        bankName={bankName}
        cardNumberMasked={cardNumberMasked}
        cardType={cardType}
        balanceFormatted={
          hideBalances ? "••••••" : formatCurrency(balance, false)
        }
        onClose={() => setShowThemeModal(false)}
        onSelectTheme={handleThemeSelected}
      />
    </>
  );
}

const styles = StyleSheet.create({
  cardContainer: {
    width: 290,
    height: 180,
    marginRight: 16,
  },
  card: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 20,
    padding: 18,
    justifyContent: "space-between",
    borderWidth: 1.5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 14,
    elevation: 8,
    backfaceVisibility: "hidden",
  },
  cardBack: {
    padding: 0,
    paddingTop: 12,
  },

  holoSheen: {
    position: "absolute",
    top: -50,
    right: -30,
    width: 140,
    height: 250,
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    transform: [{ rotate: "35deg" }],
    borderRadius: 30,
  },

  cardTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  cardBankName: {
    fontSize: 13,
    fontWeight: "800",
    color: "#FFFFFF",
    letterSpacing: 0.3,
    flex: 1,
  },
  topRightIcons: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  palettePill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.18)",
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 8,
    gap: 3,
    borderWidth: 0.5,
    borderColor: "rgba(255, 255, 255, 0.3)",
  },
  palettePillText: {
    fontSize: 9.5,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  flipPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.15)",
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 8,
    gap: 3,
  },
  flipPillText: {
    fontSize: 9,
    fontWeight: "700",
    color: "rgba(255, 255, 255, 0.8)",
  },

  cardChipRow: {
    marginVertical: 1,
  },

  cardBalanceBox: {
    marginTop: 2,
  },
  cardBalanceLabel: {
    fontSize: 9.5,
    fontWeight: "600",
    color: "rgba(255, 255, 255, 0.65)",
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  cardBalanceValue: {
    fontSize: 20,
    fontWeight: "900",
    color: "#FFFFFF",
    letterSpacing: -0.5,
    marginTop: 2,
  },

  cardBottomRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  cardNumber: {
    fontSize: 11,
    fontWeight: "700",
    color: "rgba(255, 255, 255, 0.7)",
    letterSpacing: 1.5,
  },
  cardVisaLogo: {
    fontSize: 16,
    fontWeight: "900",
    fontStyle: "italic",
    color: "#FFFFFF",
    letterSpacing: 1,
  },

  // Back Elements
  magStripe: {
    width: "100%",
    height: 32,
    backgroundColor: "#0B0F19",
  },
  backContent: {
    flex: 1,
    padding: 14,
    justifyContent: "space-between",
  },
  accRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  backFieldLabel: {
    fontSize: 8,
    fontWeight: "800",
    color: "rgba(255, 255, 255, 0.6)",
    letterSpacing: 0.6,
  },
  accNumberText: {
    fontSize: 12,
    fontWeight: "800",
    color: "#FFFFFF",
    letterSpacing: 1,
    marginTop: 2,
  },
  copyBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 4,
  },
  copyBtnDone: {
    backgroundColor: "rgba(16, 185, 129, 0.3)",
  },
  copyBtnText: {
    fontSize: 10,
    fontWeight: "800",
    color: "#FFFFFF",
  },

  securityRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  sigPanel: {
    flex: 1,
    height: 24,
    backgroundColor: "rgba(255, 255, 255, 0.8)",
    borderRadius: 4,
    justifyContent: "center",
    paddingHorizontal: 8,
  },
  sigPanelText: {
    fontSize: 7.5,
    fontWeight: "800",
    color: "#64748B",
    letterSpacing: 0.5,
  },
  securityCodeBox: {
    backgroundColor: "#F1F5F9",
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    alignItems: "center",
  },
  securityCodeLabel: {
    fontSize: 7,
    fontWeight: "800",
    color: "#475569",
  },
  securityCodeValue: {
    fontSize: 10.5,
    fontWeight: "900",
    color: "#0F172A",
  },

  backBottomRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  expiryValue: {
    fontSize: 11,
    fontWeight: "800",
    color: "#FFFFFF",
    marginTop: 1,
  },
  transferMiniBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(16, 185, 129, 0.4)",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    gap: 4,
    borderWidth: 1,
    borderColor: "rgba(16, 185, 129, 0.6)",
  },
  transferMiniBtnText: {
    fontSize: 10,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  flipBackHint: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  flipBackHintText: {
    fontSize: 9.5,
    fontWeight: "700",
    color: "rgba(255, 255, 255, 0.65)",
  },
});
