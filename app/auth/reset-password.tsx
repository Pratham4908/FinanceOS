import React, { useEffect, useMemo, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  Modal,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ThemeColors, useTheme } from "@/constants/theme";
import { supabase } from "@/lib/supabase";
import { verifyPasswordResetWithOtp, isValidEmail, validatePasswordStrength } from "@/lib/auth";

type RecoveryMethod = "code" | "link";

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default function ResetPassword() {
  const { colors, isLight } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors, isLight]);
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{
    email?: string | string[];
    code?: string | string[];
    access_token?: string | string[];
    refresh_token?: string | string[];
    error_description?: string | string[];
  }>();

  const [email, setEmail] = useState(first(params.email) || "");
  const [recoveryCode, setRecoveryCode] = useState(first(params.code) || "");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [_recoveryMethod, setRecoveryMethod] = useState<RecoveryMethod>("code");
  const [linkVerified, setLinkVerified] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  // Auto-detect link recovery on mount (Web & Deep Link)
  useEffect(() => {
    let active = true;

    const checkLinkRecovery = async () => {
      if (!supabase) return;

      const code = first(params.code);
      let accessToken = first(params.access_token);
      let refreshToken = first(params.refresh_token);

      // On Web, check window.location.hash for token
      if (Platform.OS === "web" && typeof window !== "undefined" && window.location?.hash) {
        const hashParams = new URLSearchParams(window.location.hash.substring(1));
        if (hashParams.get("access_token")) {
          accessToken = hashParams.get("access_token") || undefined;
          refreshToken = hashParams.get("refresh_token") || undefined;
        }
      }

      if (code) {
        try {
          const { error } = await supabase.auth.exchangeCodeForSession(code);
          if (!error && active) {
            setLinkVerified(true);
            setRecoveryMethod("link");
          }
        } catch {
          // Fall back to manual code entry
        }
      } else if (accessToken && refreshToken) {
        try {
          const { error } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken,
          });
          if (!error && active) {
            setLinkVerified(true);
            setRecoveryMethod("link");
          }
        } catch {
          // Fall back to manual code entry
        }
      }
    };

    void checkLinkRecovery();
    return () => {
      active = false;
    };
  }, [params.access_token, params.code, params.refresh_token]);

  const handleSubmit = async () => {
    setErrorBanner(null);

    const passwordError = validatePasswordStrength(newPassword);
    if (passwordError) {
      setErrorBanner(passwordError);
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorBanner("Passwords do not match. Please re-enter.");
      return;
    }

    setLoading(true);

    try {
      if (linkVerified) {
        // Session already authenticated via URL token
        const { error } = await supabase!.auth.updateUser({
          password: newPassword,
        });
        if (error) throw error;
      } else {
        // Manual 6-digit verification code entry
        const trimmedEmail = email.trim().toLowerCase();
        const cleanCode = recoveryCode.trim();

        if (!trimmedEmail || !isValidEmail(trimmedEmail)) {
          setErrorBanner("Please enter the email address associated with your account.");
          setLoading(false);
          return;
        }
        if (!cleanCode || cleanCode.length < 6) {
          setErrorBanner("Please enter the 6-digit recovery code from your email.");
          setLoading(false);
          return;
        }

        await verifyPasswordResetWithOtp({
          email: trimmedEmail,
          token: cleanCode,
          newPassword,
        });
      }

      setLoading(false);
      setShowSuccessModal(true);
    } catch (err: any) {
      setLoading(false);
      setErrorBanner(
        err?.message ||
          "Failed to update password. Please check your recovery code or request a new link."
      );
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

        <View style={s.iconOrb}>
          <Ionicons name="lock-closed" size={32} color={colors.primary} />
        </View>

        <Text style={s.title}>Set New Password</Text>
        <Text style={s.subtitle}>
          {linkVerified
            ? "Your recovery link has been verified. Enter your new master password below."
            : "Enter the 6-digit recovery code sent to your email and your new master password."}
        </Text>

        {/* Link Verified Notice */}
        {linkVerified && (
          <View style={s.verifiedPill}>
            <Ionicons name="checkmark-circle" size={16} color={colors.green} />
            <Text style={s.verifiedText}>Recovery link active & verified</Text>
          </View>
        )}

        {/* Error Banner */}
        {errorBanner && (
          <View style={s.errorBanner}>
            <Ionicons name="alert-circle" size={18} color="#EF4444" />
            <Text style={s.errorBannerText}>{errorBanner}</Text>
          </View>
        )}

        <View style={s.form}>
          {!linkVerified && (
            <>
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
                />
              </View>

              <View style={s.inputContainer}>
                <Text style={s.inputLabel}>6-DIGIT RECOVERY CODE</Text>
                <TextInput
                  value={recoveryCode}
                  onChangeText={(t) => {
                    setRecoveryCode(t);
                    setErrorBanner(null);
                  }}
                  placeholder="123456"
                  placeholderTextColor={colors.muted}
                  keyboardType="number-pad"
                  maxLength={6}
                  style={[s.input, s.otpInput]}
                />
              </View>
            </>
          )}

          <View style={s.inputContainer}>
            <View style={s.labelRow}>
              <Text style={s.inputLabel}>NEW MASTER PASSWORD (8+ CHARACTERS)</Text>
              <Pressable onPress={() => setShowPassword(!showPassword)}>
                <Text style={s.showPasswordText}>
                  {showPassword ? "Hide" : "Show"}
                </Text>
              </Pressable>
            </View>
            <TextInput
              value={newPassword}
              onChangeText={(t) => {
                setNewPassword(t);
                setErrorBanner(null);
              }}
              placeholder="••••••••••••"
              placeholderTextColor={colors.muted}
              secureTextEntry={!showPassword}
              style={s.input}
            />
          </View>

          <View style={s.inputContainer}>
            <Text style={s.inputLabel}>CONFIRM NEW MASTER PASSWORD</Text>
            <TextInput
              value={confirmPassword}
              onChangeText={(t) => {
                setConfirmPassword(t);
                setErrorBanner(null);
              }}
              placeholder="••••••••••••"
              placeholderTextColor={colors.muted}
              secureTextEntry={!showPassword}
              style={s.input}
            />
          </View>

          <Pressable
            onPress={handleSubmit}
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
                <Text style={s.buttonText}>Updating Master Password…</Text>
              </View>
            ) : (
              <Text style={s.buttonText}>Update Password & Access Vault</Text>
            )}
          </Pressable>
        </View>
      </ScrollView>

      {/* Password Updated Celebratory Success Modal */}
      <Modal
        visible={showSuccessModal}
        transparent
        animationType="fade"
        onRequestClose={() => {
          setShowSuccessModal(false);
          void supabase?.auth.signOut().catch(() => {}).finally(() => {
            router.replace("/auth/login");
          });
        }}
      >
        <View style={s.modalOverlay}>
          <View style={s.modalCard}>
            <View style={s.successOrb}>
              <Ionicons name="checkmark-done" size={38} color={colors.green} />
            </View>

            <Text style={s.modalTitle}>Password Reset Complete! 🎉</Text>
            <Text style={s.modalSubtitle}>
              Your master password has been securely updated. You can now sign in to your sovereign financial ledger.
            </Text>

            <Pressable
              onPress={() => {
                setShowSuccessModal(false);
                void supabase?.auth.signOut().catch(() => {}).finally(() => {
                  router.replace("/auth/login");
                });
              }}
              style={s.modalPrimaryBtn}
            >
              <Text style={s.modalPrimaryBtnText}>Sign In to Vault ›</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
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
    marginBottom: 20,
  },
  verifiedPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(16, 185, 129, 0.12)",
    borderWidth: 1,
    borderColor: "rgba(16, 185, 129, 0.35)",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    marginBottom: 18,
    alignSelf: "flex-start",
  },
  verifiedText: {
    fontSize: 12,
    fontWeight: "800",
    color: colors.green,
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
  labelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: "900",
    color: colors.secondary,
    letterSpacing: 0.8,
  },
  showPasswordText: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.primary,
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
  otpInput: {
    fontSize: 22,
    fontWeight: "900",
    letterSpacing: 8,
    textAlign: "center",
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
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.75)",
    alignItems: "center",
    justifyContent: "center",
    padding: 18,
    ...Platform.select({
      web: { backdropFilter: "blur(6px)" },
    }),
  },
  modalCard: {
    width: "100%",
    maxWidth: 420,
    backgroundColor: colors.card,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: 24,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.45,
    shadowRadius: 20,
    elevation: 12,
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
  modalTitle: {
    fontSize: 20,
    fontWeight: "900",
    color: colors.text,
    textAlign: "center",
    marginBottom: 8,
  },
  modalSubtitle: {
    fontSize: 13,
    lineHeight: 20,
    color: colors.secondary,
    textAlign: "center",
    marginBottom: 20,
  },
  modalPrimaryBtn: {
    width: "100%",
    height: 50,
    borderRadius: 14,
    backgroundColor: colors.green,
    alignItems: "center",
    justifyContent: "center",
  },
  modalPrimaryBtnText: {
    fontSize: 14,
    fontWeight: "900",
    color: "#FFFFFF",
  },
});
