import React, { useState, useEffect, useMemo } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ThemeColors, useTheme } from "@/constants/theme";
import { sendPasswordReset, isValidEmail } from "@/lib/auth";

export default function ForgotPassword() {
  const { colors, isLight } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors, isLight]);
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sentSuccess, setSentSuccess] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [timer, setTimer] = useState(0);

  useEffect(() => {
    let interval: any;
    if (timer > 0) {
      interval = setInterval(() => setTimer((t) => t - 1), 1000);
    }
    return () => clearInterval(interval);
  }, [timer]);

  const handleSendReset = async () => {
    setErrorBanner(null);
    const trimmed = email.trim().toLowerCase();

    if (!trimmed) {
      setErrorBanner("Please enter your account email address.");
      return;
    }
    if (!isValidEmail(trimmed)) {
      setErrorBanner("Please enter a valid email address (e.g. name@domain.com).");
      return;
    }

    setLoading(true);
    try {
      await sendPasswordReset(trimmed);
      setSentSuccess(true);
      setTimer(60);
    } catch (err: any) {
      setErrorBanner(
        err?.message || "Unable to send recovery email. Please check the address or try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={s.screen}
    >
      <ScrollView
        contentContainerStyle={[
          s.content,
          {
            paddingTop: Math.max(insets.top, Platform.OS === "web" ? 24 : 16) + 12,
            paddingBottom: Math.max(insets.bottom, 20) + 40,
          },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <Pressable
          style={s.backBtn}
          onPress={() => {
            if (router.canGoBack()) {
              router.back();
            } else {
              router.replace("/auth/login");
            }
          }}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Ionicons name="arrow-back" size={20} color={colors.text} />
          <Text style={s.backText}>Back</Text>
        </Pressable>

        {!sentSuccess ? (
          <>
            <View style={s.iconOrb}>
              <Ionicons name="key-outline" size={32} color={colors.primary} />
            </View>

            <Text style={s.title}>Reset Master Password</Text>
            <Text style={s.subtitle}>
              Enter your registered account email. We will send a secure recovery link and a 6-digit verification code.
            </Text>

            {errorBanner && (
              <View style={s.errorBanner}>
                <Ionicons name="alert-circle" size={18} color="#EF4444" />
                <Text style={s.errorBannerText}>{errorBanner}</Text>
              </View>
            )}

            <View style={s.form}>
              <View style={s.inputContainer}>
                <Text style={s.inputLabel}>ACCOUNT EMAIL ADDRESS</Text>
                <TextInput
                  value={email}
                  onChangeText={(t) => {
                    setEmail(t);
                    setErrorBanner(null);
                  }}
                  placeholder="you@domain.com"
                  placeholderTextColor={colors.muted}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  style={s.input}
                  autoFocus
                />
              </View>

              <Pressable
                onPress={handleSendReset}
                style={({ pressed }) => [
                  s.button,
                  pressed && s.buttonPressed,
                  loading && { opacity: 0.7 },
                ]}
                disabled={loading}
              >
                {loading ? (
                  <View style={s.loadingRow}>
                    <ActivityIndicator size="small" color={colors.onPrimary} />
                    <Text style={s.buttonText}>Dispatching Recovery Email…</Text>
                  </View>
                ) : (
                  <Text style={s.buttonText}>Send Password Recovery Link</Text>
                )}
              </Pressable>

              <Pressable
                onPress={() =>
                  router.push({
                    pathname: "/auth/reset-password",
                    params: { email: email.trim().toLowerCase() },
                  })
                }
                style={s.haveCodeBtn}
              >
                <Text style={s.haveCodeText}>
                  Already have a 6-digit recovery code?{" "}
                  <Text style={s.haveCodeHighlight}>Enter Code Here</Text>
                </Text>
              </Pressable>
            </View>
          </>
        ) : (
          /* Confirmation Success Card */
          <View style={s.successCard}>
            <View style={s.successOrb}>
              <Ionicons name="mail-unread" size={38} color={colors.green} />
            </View>

            <Text style={s.successTitle}>Recovery Email Sent! 📩</Text>
            <Text style={s.successDesc}>
              We sent a password recovery link and a 6-digit code to{" "}
              <Text style={s.emailHighlight}>{email.trim()}</Text>.
            </Text>

            <View style={s.noticeBox}>
              <Ionicons name="information-circle" size={18} color={colors.primary} />
              <Text style={s.noticeText}>
                <Text style={{ fontWeight: "900" }}>Note:</Text> If clicking the link opens a "localhost refused to connect" error, do not worry! Simply copy the 6-digit code from your email and enter it below.
              </Text>
            </View>

            <Pressable
              onPress={() =>
                router.push({
                  pathname: "/auth/reset-password",
                  params: { email: email.trim().toLowerCase() },
                })
              }
              style={s.primaryActionBtn}
            >
              <Text style={s.primaryActionBtnText}>
                Enter 6-Digit Code to Reset ›
              </Text>
            </Pressable>

            <View style={s.resendContainer}>
              {timer > 0 ? (
                <Text style={s.timerText}>Resend email in {timer}s</Text>
              ) : (
                <Pressable onPress={handleSendReset}>
                  <Text style={s.resendText}>Resend Recovery Email</Text>
                </Pressable>
              )}
            </View>
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: 24,
    maxWidth: 480,
    width: "100%",
    alignSelf: "center",
  },
  backBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 24,
  },
  backText: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.text,
  },
  iconOrb: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: `${colors.primary}18`,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderColor: `${colors.primary}40`,
    marginBottom: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: "900",
    color: colors.text,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 22,
    color: colors.secondary,
    marginTop: 8,
    marginBottom: 24,
  },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "rgba(239, 68, 68, 0.12)",
    borderWidth: 1,
    borderColor: "rgba(239, 68, 68, 0.35)",
    padding: 12,
    borderRadius: 12,
    marginBottom: 18,
  },
  errorBannerText: {
    flex: 1,
    fontSize: 12,
    fontWeight: "700",
    color: "#EF4444",
    lineHeight: 18,
  },
  form: {
    gap: 16,
  },
  inputContainer: {
    gap: 6,
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: "900",
    color: colors.secondary,
    letterSpacing: 0.8,
  },
  input: {
    height: 54,
    backgroundColor: colors.card,
    borderRadius: 15,
    paddingHorizontal: 16,
    fontSize: 15,
    color: colors.text,
    borderWidth: 1,
    borderColor: colors.border,
  },
  button: {
    height: 54,
    borderRadius: 15,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 4,
  },
  buttonPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.99 }],
  },
  buttonText: {
    color: colors.onPrimary,
    fontWeight: "900",
    fontSize: 15,
  },
  loadingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  haveCodeBtn: {
    alignSelf: "center",
    paddingVertical: 12,
  },
  haveCodeText: {
    fontSize: 13,
    color: colors.secondary,
    fontWeight: "600",
  },
  haveCodeHighlight: {
    color: colors.primary,
    fontWeight: "900",
  },
  successCard: {
    backgroundColor: colors.card,
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: 24,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 8,
  },
  successOrb: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "rgba(16, 185, 129, 0.15)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderColor: "rgba(16, 185, 129, 0.35)",
    marginBottom: 16,
  },
  successTitle: {
    fontSize: 22,
    fontWeight: "900",
    color: colors.text,
    marginBottom: 8,
  },
  successDesc: {
    fontSize: 14,
    lineHeight: 22,
    color: colors.secondary,
    textAlign: "center",
    marginBottom: 18,
  },
  emailHighlight: {
    color: colors.text,
    fontWeight: "900",
  },
  noticeBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    backgroundColor: `${colors.primary}12`,
    borderWidth: 1,
    borderColor: `${colors.primary}30`,
    borderRadius: 14,
    padding: 14,
    marginBottom: 20,
  },
  noticeText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
    color: colors.text,
  },
  primaryActionBtn: {
    width: "100%",
    height: 52,
    borderRadius: 14,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  primaryActionBtnText: {
    color: colors.onPrimary,
    fontWeight: "900",
    fontSize: 15,
  },
  resendContainer: {
    paddingVertical: 4,
  },
  timerText: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.muted,
  },
  resendText: {
    fontSize: 13,
    fontWeight: "800",
    color: colors.primary,
  },
});
