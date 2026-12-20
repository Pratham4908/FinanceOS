import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AccessibilityInfo,
  ActivityIndicator,
  Animated,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useTheme, ThemeColors } from "@/constants/theme";
import { showAlert } from "@/lib/dialog";
import { triggerHaptic } from "@/lib/haptics";
import { useFinanceStore } from "@/lib/store";
import { APP_TOUR_ROUTES, APP_TOUR_STEPS } from "@/lib/appTour";
import { BrandLogo } from "./BrandLogo";

interface OnboardingModalProps {
  visible: boolean;
}

export function OnboardingModal({ visible }: OnboardingModalProps) {
  const { colors, isLight } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors, isLight]);
  const { width, height } = useWindowDimensions();
  const [currentStep, setCurrentStep] = useState(0);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const completeOnboarding = useFinanceStore((state) => state.completeOnboarding);
  const entrance = useRef(new Animated.Value(1)).current;
  const halo = useRef(new Animated.Value(0)).current;
  const step = APP_TOUR_STEPS[currentStep];
  const accent = colors[step.accent];
  const onAccent =
    step.accent === "primary"
      ? colors.onPrimary
      : step.accent === "gold"
        ? "#042F2E"
        : "#FFFFFF";

  useEffect(() => {
    let active = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (active) setReduceMotion(enabled);
    });
    const subscription = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduceMotion);
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    if (!visible) return;
    const destination = APP_TOUR_ROUTES[step.id];
    if (destination) router.replace(destination as any);
  }, [currentStep, step.id, visible]);

  useEffect(() => {
    if (reduceMotion) {
      entrance.setValue(1);
      halo.setValue(0);
      return;
    }

    entrance.setValue(0);
    Animated.spring(entrance, {
      toValue: 1,
      friction: 8,
      tension: 64,
      useNativeDriver: true,
    }).start();

    const pulse = Animated.sequence([
      Animated.timing(halo, { toValue: 1, duration: 900, useNativeDriver: true }),
      Animated.timing(halo, { toValue: 0, duration: 900, useNativeDriver: true }),
    ]);
    pulse.start();
    return () => pulse.stop();
  }, [currentStep, entrance, halo, reduceMotion]);

  const finishTour = async () => {
    if (finishing) return;
    setFinishing(true);
    try {
      router.replace("/(tabs)/home");
      await completeOnboarding();
      setCurrentStep(0);
    } catch {
      showAlert("Tour not saved", "FinanceOS could not save this preference. You can close the tour and try again later.");
    } finally {
      setFinishing(false);
    }
  };

  const goNext = () => {
    void triggerHaptic("selection");
    if (currentStep < APP_TOUR_STEPS.length - 1) {
      setCurrentStep((index) => Math.min(index + 1, APP_TOUR_STEPS.length - 1));
      AccessibilityInfo.announceForAccessibility(`${APP_TOUR_STEPS[currentStep + 1].title}. Step ${currentStep + 2} of ${APP_TOUR_STEPS.length}.`);
      return;
    }
    void finishTour();
  };

  const goBack = () => {
    void triggerHaptic("selection");
    setCurrentStep((index) => Math.max(0, index - 1));
  };

  const handleSkip = () => void finishTour();
  const translateX = entrance.interpolate({ inputRange: [0, 1], outputRange: [14, 0] });
  const iconScale = halo.interpolate({ inputRange: [0, 1], outputRange: [1, 1.055] });
  const iconGlow = halo.interpolate({ inputRange: [0, 1], outputRange: [0.08, 0.24] });

  return (
    <Modal
      visible={visible}
      transparent
      animationType={reduceMotion ? "none" : "fade"}
      onRequestClose={handleSkip}
      statusBarTranslucent
    >
      <View style={s.overlay}>
        <View
          style={[s.modalCard, { width: Math.min(width - 32, 460), height: Math.max(360, Math.min(height - 40, 680)) }]}
          accessibilityViewIsModal
        >
          <View style={s.header}>
            <View style={s.brandRow}>
              <BrandLogo size="sm" />
              <View style={s.stepStatus}>
                <Text style={s.stepStatusText}>BUTTON-BY-BUTTON GUIDE</Text>
                <Text style={s.stepCounter}>{String(currentStep + 1).padStart(2, "0")} / {String(APP_TOUR_STEPS.length).padStart(2, "0")}</Text>
              </View>
            </View>
            <Pressable
              onPress={handleSkip}
              disabled={finishing}
              hitSlop={12}
              style={({ pressed }) => [s.skipButton, pressed && s.pressed]}
              accessibilityRole="button"
              accessibilityLabel="Skip app tour"
              accessibilityHint="Closes the guide and opens FinanceOS. You can replay it from Settings."
            >
              <Text style={s.skipText}>Skip</Text>
              <Ionicons name="close" size={15} color={colors.secondary} />
            </Pressable>
          </View>

          <View
            style={s.progressTrack}
            accessibilityRole="progressbar"
            accessibilityLabel="Tour progress"
            accessibilityValue={{ min: 0, max: APP_TOUR_STEPS.length, now: currentStep + 1, text: `Step ${currentStep + 1} of ${APP_TOUR_STEPS.length}` }}
          >
            <Animated.View
              style={[
                s.progressFill,
                { backgroundColor: accent, width: `${((currentStep + 1) / APP_TOUR_STEPS.length) * 100}%` },
              ]}
            />
          </View>

          <ScrollView
            style={s.stepScroll}
            contentContainerStyle={s.stepContent}
            showsVerticalScrollIndicator={false}
            bounces={false}
          >
            <Animated.View
              style={[
                s.stepBody,
                {
                  opacity: entrance,
                  transform: [{ translateX }, { scale: entrance.interpolate({ inputRange: [0, 1], outputRange: [0.985, 1] }) }],
                },
              ]}
            >
              <View style={s.heroWrap}>
                <Animated.View
                  style={[
                    s.heroHalo,
                    {
                      backgroundColor: accent,
                      opacity: iconGlow,
                      transform: [{ scale: iconScale }],
                    },
                  ]}
                />
                <View style={[s.iconOrb, { borderColor: `${accent}55`, backgroundColor: `${accent}16` }]}>
                  <Ionicons name={step.icon as keyof typeof Ionicons.glyphMap} size={34} color={accent} />
                </View>
              </View>

              <View style={[s.eyebrowPill, { backgroundColor: `${accent}17`, borderColor: `${accent}38` }]}>
                <Text style={[s.eyebrow, { color: accent }]}>{step.eyebrow}</Text>
              </View>

              <Text style={s.stepTitle} accessibilityRole="header" accessibilityLiveRegion="polite">{step.title}</Text>
              <Text style={s.stepDescription}>{step.description}</Text>

              <View style={s.buttonCard}>
                <View style={[s.whereIcon, { backgroundColor: `${accent}18` }]}>
                  <Ionicons name="hand-right-outline" size={16} color={accent} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.whereLabel}>BUTTON OR FEATURE</Text>
                  <Text style={s.whereText}>{step.button}</Text>
                </View>
              </View>

              <View style={s.whereCard}>
                <View style={[s.whereIcon, { backgroundColor: `${accent}18` }]}>
                  <Ionicons name="navigate-outline" size={16} color={accent} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.whereLabel}>WHERE TO FIND IT</Text>
                  <Text style={s.whereText}>{step.where}</Text>
                </View>
              </View>
            </Animated.View>
          </ScrollView>

          <View style={s.footer}>
            {currentStep > 0 ? (
              <Pressable
                onPress={goBack}
                disabled={finishing}
                style={({ pressed }) => [s.backButton, pressed && s.pressed]}
                accessibilityRole="button"
                accessibilityLabel="Previous tour step"
              >
                <Ionicons name="arrow-back" size={17} color={colors.text} />
                <Text style={s.backButtonText}>Back</Text>
              </Pressable>
            ) : (
              <View style={s.backSpacer} />
            )}

            <Pressable
              onPress={goNext}
              disabled={finishing}
              style={({ pressed }) => [s.primaryButton, { backgroundColor: accent }, pressed && s.primaryPressed, finishing && s.buttonDisabled]}
              accessibilityRole="button"
              accessibilityLabel={currentStep === APP_TOUR_STEPS.length - 1 ? "Finish app tour" : "Next tour step"}
              accessibilityState={{ disabled: finishing, busy: finishing }}
            >
              {finishing ? (
                <ActivityIndicator size="small" color={onAccent} />
              ) : (
                <>
                  <Text style={[s.primaryButtonText, { color: onAccent }]}>{currentStep === APP_TOUR_STEPS.length - 1 ? "Start exploring" : "Continue"}</Text>
                  <Ionicons name={currentStep === APP_TOUR_STEPS.length - 1 ? "checkmark" : "arrow-forward"} size={17} color={onAccent} />
                </>
              )}
            </Pressable>
          </View>
          <Text style={s.footerHint}>Use Back or Skip any time · Replay from Settings</Text>
        </View>
      </View>
    </Modal>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(3, 7, 18, 0.78)",
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
    ...Platform.select({ web: { backdropFilter: "blur(10px)" } }),
  },
  modalCard: {
    width: "100%",
    backgroundColor: colors.card,
    borderRadius: 26,
    borderWidth: 1,
    borderColor: colors.borderLight,
    padding: 20,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 18 },
    shadowOpacity: 0.38,
    shadowRadius: 28,
    elevation: 18,
    overflow: "hidden",
  },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 15 },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  stepStatus: { gap: 2 },
  stepStatusText: { color: colors.secondary, fontSize: 9, fontWeight: "900", letterSpacing: 1.3 },
  stepCounter: { color: colors.text, fontSize: 12, fontWeight: "800", letterSpacing: 0.6 },
  skipButton: {
    minHeight: 42,
    paddingHorizontal: 12,
    borderRadius: 14,
    backgroundColor: colors.backgroundElevated,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
  },
  skipText: { color: colors.secondary, fontSize: 12, fontWeight: "800" },
  pressed: { opacity: 0.78, transform: [{ scale: 0.98 }] },
  progressTrack: { height: 5, borderRadius: 4, backgroundColor: colors.track, overflow: "hidden", marginBottom: 4 },
  progressFill: { height: "100%", borderRadius: 4 },
  stepScroll: { flex: 1 },
  stepContent: { flexGrow: 1, justifyContent: "center", paddingVertical: 12 },
  stepBody: { alignItems: "center", paddingHorizontal: 2 },
  heroWrap: { width: 86, height: 86, alignItems: "center", justifyContent: "center", marginBottom: 12 },
  heroHalo: { position: "absolute", width: 78, height: 78, borderRadius: 39 },
  iconOrb: { width: 68, height: 68, borderRadius: 24, alignItems: "center", justifyContent: "center", borderWidth: 1.5 },
  eyebrowPill: { paddingHorizontal: 11, paddingVertical: 6, borderRadius: 999, borderWidth: 1, marginBottom: 10 },
  eyebrow: { fontSize: 9, fontWeight: "900", letterSpacing: 0.95, textAlign: "center" },
  stepTitle: { color: colors.text, fontSize: 23, lineHeight: 29, fontWeight: "900", letterSpacing: -0.55, textAlign: "center", marginBottom: 8 },
  stepDescription: { color: colors.secondary, fontSize: 13, lineHeight: 19, fontWeight: "500", textAlign: "center", maxWidth: 390 },
  whereCard: {
    width: "100%",
    marginTop: 16,
    padding: 12,
    borderRadius: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.backgroundElevated,
    borderWidth: 1,
    borderColor: colors.border,
  },
  buttonCard: {
    width: "100%",
    marginTop: 12,
    padding: 12,
    borderRadius: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.cardElevated,
    borderWidth: 1,
    borderColor: colors.borderHighlight,
  },
  whereIcon: { width: 34, height: 34, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  whereLabel: { color: colors.muted, fontSize: 8, fontWeight: "900", letterSpacing: 1.1, marginBottom: 3 },
  whereText: { color: colors.text, fontSize: 11, lineHeight: 16, fontWeight: "800" },
  footer: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 12 },
  backSpacer: { minWidth: 86, minHeight: 50 },
  backButton: { minWidth: 86, minHeight: 50, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, borderRadius: 15, backgroundColor: colors.backgroundElevated, borderWidth: 1, borderColor: colors.border },
  backButtonText: { color: colors.text, fontSize: 13, fontWeight: "800" },
  primaryButton: { flex: 1, minHeight: 50, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, borderRadius: 15, paddingHorizontal: 14, shadowColor: colors.primary, shadowOffset: { width: 0, height: 5 }, shadowOpacity: 0.24, shadowRadius: 10, elevation: 4 },
  primaryPressed: { opacity: 0.86, transform: [{ scale: 0.985 }] },
  buttonDisabled: { opacity: 0.6 },
  primaryButtonText: { color: "#FFFFFF", fontSize: 13, fontWeight: "900", letterSpacing: 0.2 },
  footerHint: { marginTop: 10, color: colors.muted, fontSize: 10, fontWeight: "600", textAlign: "center" },
});
