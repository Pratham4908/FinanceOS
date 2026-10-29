import React, { useState } from "react";
import {
  Modal,
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
  useWindowDimensions,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors, useTheme, ThemeColors } from "@/constants/theme";
import { useFinanceStore } from "@/lib/store";
import { BrandLogo } from "./BrandLogo";

interface OnboardingModalProps {
  visible: boolean;
  onClose: () => void;
}

interface Step {
  icon: keyof typeof Ionicons.glyphMap;
  badge: string;
  badgeColor: string;
  title: string;
  description: string;
  highlight: string;
}

const STEPS: Step[] = [
  {
    icon: "shield-checkmark",
    badge: "HARDWARE-ISOLATED",
    badgeColor: colors.primary,
    title: "Welcome to FinanceOS",
    description:
      "Your financial command center is completely private. Every user receives a cryptographically isolated ledger with zero third-party telemetry.",
    highlight: "100% Sovereign Privacy",
  },
  {
    icon: "business",
    badge: "REAL BANK LINKING",
    badgeColor: colors.green,
    title: "Live Banking & PAN Sync",
    description:
      "Connect your actual bank accounts and PAN through RBI-regulated Account Aggregators. View your true net worth with zero fake or mock data.",
    highlight: "Automated Bank Ingestion",
  },
  {
    icon: "trending-up",
    badge: "WEALTH INTELLIGENCE",
    badgeColor: "#F59E0B",
    title: "Automations & AI Insights",
    description:
      "Schedule recurring rules, receive intelligent spending anomaly alerts, and get real-time cash flow diagnostics built to protect and grow your capital.",
    highlight: "Zero Manual Bookkeeping",
  },
  {
    icon: "finger-print",
    badge: "BIOMETRIC VAULT",
    badgeColor: colors.violet,
    title: "Biometric & Offline Protection",
    description:
      "Secure your vault with Face ID, Fingerprint, or Master PIN. All data is cached on your device for lightning-fast offline operation.",
    highlight: "You Own Your Financial Future",
  },
];

export function OnboardingModal({ visible, onClose }: OnboardingModalProps) {
  const { colors, isLight } = useTheme();
  const s = React.useMemo(() => createStyles(colors), [colors, isLight]);
  const [currentStep, setCurrentStep] = useState(0);
  const completeOnboarding = useFinanceStore((s) => s.completeOnboarding);
  const { width } = useWindowDimensions();

  const handleNext = async () => {
    if (currentStep < STEPS.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      await completeOnboarding();
      onClose();
    }
  };

  const handleSkip = async () => {
    await completeOnboarding();
    onClose();
  };

  const step = STEPS[currentStep];

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleSkip}
    >
      <View style={s.overlay}>
        <View style={[s.modalCard, { maxWidth: Math.min(width - 32, 460) }]}>
          {/* Header Bar */}
          <View style={s.modalHeader}>
            <BrandLogo size="sm" />
            <Pressable
              onPress={handleSkip}
              hitSlop={12}
              style={s.skipButton}
              accessibilityLabel="Skip onboarding"
            >
              <Text style={s.skipText}>Skip</Text>
            </Pressable>
          </View>

          {/* Central Hero Icon & Badge */}
          <View style={s.heroContainer}>
            <View
              style={[
                s.iconOrb,
                {
                  backgroundColor: `${step.badgeColor}18`,
                  borderColor: `${step.badgeColor}40`,
                },
              ]}
            >
              <Ionicons name={step.icon} size={36} color={step.badgeColor} />
            </View>

            <View
              style={[
                s.badgePill,
                {
                  backgroundColor: `${step.badgeColor}15`,
                  borderColor: `${step.badgeColor}35`,
                },
              ]}
            >
              <Text style={[s.badgeText, { color: step.badgeColor }]}>
                {step.badge}
              </Text>
            </View>

            <Text style={s.stepTitle}>{step.title}</Text>
            <Text style={s.stepDescription}>{step.description}</Text>

            <View style={s.highlightCard}>
              <Ionicons
                name="checkmark-circle"
                size={16}
                color={colors.green}
              />
              <Text style={s.highlightText}>{step.highlight}</Text>
            </View>
          </View>

          {/* Step Indicators */}
          <View style={s.dotsRow}>
            {STEPS.map((_, i) => (
              <View
                key={i}
                style={[
                  s.dot,
                  i === currentStep && s.dotActive,
                  i === currentStep && { backgroundColor: step.badgeColor },
                ]}
              />
            ))}
          </View>

          {/* Action Footer */}
          <View style={s.footerRow}>
            {currentStep > 0 && (
              <Pressable
                onPress={() => setCurrentStep(currentStep - 1)}
                style={s.backBtn}
              >
                <Text style={s.backBtnText}>Back</Text>
              </Pressable>
            )}

            <Pressable
              onPress={handleNext}
              style={({ pressed }) => [
                s.nextBtn,
                { backgroundColor: step.badgeColor },
                pressed && { opacity: 0.85, transform: [{ scale: 0.98 }] },
              ]}
            >
              <Text style={s.nextBtnText}>
                {currentStep === STEPS.length - 1
                  ? "Launch Command Center 🚀"
                  : "Next Step ›"}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.75)",
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
    ...Platform.select({
      web: { backdropFilter: "blur(8px)" },
    }),
  },
  modalCard: {
    width: "100%",
    backgroundColor: colors.card,
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.5,
    shadowRadius: 24,
    elevation: 16,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 20,
  },
  skipButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: colors.backgroundElevated,
    borderWidth: 1,
    borderColor: colors.border,
  },
  skipText: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.secondary,
  },
  heroContainer: {
    alignItems: "center",
    paddingVertical: 10,
  },
  iconOrb: {
    width: 76,
    height: 76,
    borderRadius: 38,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    marginBottom: 16,
  },
  badgePill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
    borderWidth: 1,
    marginBottom: 12,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 0.8,
  },
  stepTitle: {
    fontSize: 22,
    fontWeight: "900",
    color: colors.text,
    textAlign: "center",
    marginBottom: 10,
  },
  stepDescription: {
    fontSize: 14,
    lineHeight: 22,
    color: colors.secondary,
    textAlign: "center",
    marginBottom: 16,
  },
  highlightCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.backgroundElevated,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  highlightText: {
    fontSize: 12,
    fontWeight: "800",
    color: colors.text,
  },
  dotsRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
    marginVertical: 20,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.border,
  },
  dotActive: {
    width: 24,
    borderRadius: 4,
  },
  footerRow: {
    flexDirection: "row",
    gap: 12,
    alignItems: "center",
  },
  backBtn: {
    flex: 1,
    height: 50,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.backgroundElevated,
    borderWidth: 1,
    borderColor: colors.border,
  },
  backBtnText: {
    fontSize: 14,
    fontWeight: "800",
    color: colors.secondary,
  },
  nextBtn: {
    flex: 2,
    height: 50,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  nextBtnText: {
    fontSize: 14,
    fontWeight: "900",
    color: "#FFFFFF",
    letterSpacing: 0.3,
  },
});
