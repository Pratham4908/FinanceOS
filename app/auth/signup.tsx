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
  Modal,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ThemeColors, useTheme } from "@/constants/theme";
import { useFinanceStore, getActiveUserId } from "@/lib/store";
import { BrandLogo } from "@/components/BrandLogo";
import { resolveAuthRouteIdentity } from "@/lib/authPrefill";
import {
  signUpWithEmail,
  signUpWithPhone,
  sendSignupOtp,
  verifySignupOtp,
  isValidEmail,
  isValidPhone,
  normalizePhone,
  isUserAlreadyExistsError,
  validatePasswordStrength,
} from "@/lib/auth";

type SignupType = "email" | "phone";

export default function Signup() {
  const { colors, isLight } = useTheme();
  const insets = useSafeAreaInsets();
  const s = useMemo(() => createStyles(colors), [colors, isLight]);
  const params = useLocalSearchParams<{ prefill?: string; type?: string }>();
  const initialIdentity = resolveAuthRouteIdentity(params.type, params.prefill);
  const [signupType, setSignupType] = useState<SignupType>(initialIdentity.type);

  const [email, setEmail] = useState(initialIdentity.email);
  const [phone, setPhone] = useState(initialIdentity.phone);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // OTP Verification Step
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [timer, setTimer] = useState(0);

  // Feedback State
  const [loading, setLoading] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [showAlreadyExistsModal, setShowAlreadyExistsModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  useEffect(() => {
    let interval: any;
    if (timer > 0) {
      interval = setInterval(() => setTimer((t) => t - 1), 1000);
    }
    return () => clearInterval(interval);
  }, [timer]);

  const activeIdentifier = signupType === "email" ? email.trim() : phone.trim();

  const handleInitialSignup = async () => {
    setErrorBanner(null);

    // Validation
    if (signupType === "email") {
      const trimmedEmail = email.trim().toLowerCase();
      if (!trimmedEmail) {
        setErrorBanner("Please enter your email address.");
        return;
      }
      if (!isValidEmail(trimmedEmail)) {
        setErrorBanner("Please enter a valid email address (e.g. name@domain.com).");
        return;
      }
    } else {
      const cleanPhone = phone.trim();
      if (!cleanPhone || !isValidPhone(cleanPhone)) {
        setErrorBanner("Please enter a valid mobile number with country code (e.g. +91 9876543210).");
        return;
      }
    }

    const passwordError = validatePasswordStrength(password);
    if (passwordError) {
      setErrorBanner(passwordError);
      return;
    }
    if (password !== confirmPassword) {
      setErrorBanner("Passwords do not match. Please re-enter.");
      return;
    }

    setLoading(true);
    try {
      // 1. Initiate Signup
      if (signupType === "email") {
        const trimmedEmail = email.trim().toLowerCase();
        const data = await signUpWithEmail({
          email: trimmedEmail,
          password,
          phone: phone.trim() ? phone.trim() : undefined,
        });

        // If user already active or session returned
        if (data?.session && data?.user?.id) {
          const prevUid = getActiveUserId();
          if (prevUid && prevUid !== data.user.id) {
            useFinanceStore.getState().clearUserData();
          }
          if (getActiveUserId() !== data.user.id || !useFinanceStore.getState().hydrated) {
            await useFinanceStore.getState().hydrate(data.user.id);
          }
          setLoading(false);
          setShowSuccessModal(true);
          return;
        }

        // Supabase sends confirmation email with OTP code
        setIsVerifyingOtp(true);
        setTimer(30);
      } else {
        const formatted = normalizePhone(phone.trim());
        const data = await signUpWithPhone({
          phone: formatted,
          password,
          email: email.trim() ? email.trim() : undefined,
        });

        if (data?.session && data?.user?.id) {
          const prevUid = getActiveUserId();
          if (prevUid && prevUid !== data.user.id) {
            useFinanceStore.getState().clearUserData();
          }
          if (getActiveUserId() !== data.user.id || !useFinanceStore.getState().hydrated) {
            await useFinanceStore.getState().hydrate(data.user.id);
          }
          setLoading(false);
          setShowSuccessModal(true);
          return;
        }

        setIsVerifyingOtp(true);
        setTimer(30);
      }
      setLoading(false);
    } catch (err: any) {
      setLoading(false);
      if (isUserAlreadyExistsError(err)) {
        setErrorBanner("An account with this email or phone number already exists.");
        setShowAlreadyExistsModal(true);
      } else {
        setErrorBanner(err?.message || "Registration failed. Please check your information.");
      }
    }
  };

  const handleVerifyOtp = async () => {
    if (!otpCode.trim() || otpCode.trim().length < 6) {
      setErrorBanner("Please enter the 6-digit verification code.");
      return;
    }

    setLoading(true);
    setErrorBanner(null);

    try {
      let data: any;
      if (signupType === "email") {
        data = await verifySignupOtp({
          email: email.trim().toLowerCase(),
          token: otpCode.trim(),
        });
      } else {
        data = await verifySignupOtp({
          phone: normalizePhone(phone.trim()),
          token: otpCode.trim(),
        });
      }

      if (data?.user?.id) {
        const prevUid = getActiveUserId();
        if (prevUid && prevUid !== data.user.id) {
          useFinanceStore.getState().clearUserData();
        }
        if (getActiveUserId() !== data.user.id || !useFinanceStore.getState().hydrated) {
          await useFinanceStore.getState().hydrate(data.user.id);
        }
      }

      setLoading(false);
      setIsVerifyingOtp(false);
      setShowSuccessModal(true);
    } catch (err: any) {
      setLoading(false);
      setErrorBanner(
        err?.message || "Invalid verification code. Please check your inbox/messages or resend."
      );
    }
  };

  const handleResendOtp = async () => {
    setErrorBanner(null);
    setLoading(true);
    try {
      if (signupType === "email") {
        await sendSignupOtp({ email: email.trim().toLowerCase() });
      } else {
        await sendSignupOtp({ phone: normalizePhone(phone.trim()) });
      }
      setTimer(30);
    } catch (err: any) {
      setErrorBanner(err?.message || "Unable to resend verification code right now.");
    } finally {
      setLoading(false);
    }
  };

  const navigateToLogin = () => {
    setShowAlreadyExistsModal(false);
    router.replace({
      pathname: "/auth/login",
      params: {
        prefill: activeIdentifier,
        type: signupType,
      },
    });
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
            paddingTop: Math.max(insets.top, 20) + 12,
            paddingBottom: Math.max(insets.bottom, 20) + 16,
          },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <Pressable
          onPress={() => {
            if (router.canGoBack()) {
              router.back();
            } else {
              router.replace("/auth");
            }
          }}
          style={s.backBtn}
          accessibilityRole="button"
          accessibilityLabel="Back"
        >
          <Ionicons name="arrow-back" size={20} color={colors.text} />
          <Text style={s.backText}>Back</Text>
        </Pressable>

        <View style={s.header}>
          <BrandLogo size="lg" />
          <Text style={s.title}>Create Private Vault</Text>
          <Text style={s.subtitle}>
            Register with email or phone to keep each account's records separate.
          </Text>
        </View>

        {/* Tab Switcher: Email vs Phone Registration */}
        <View style={s.tabContainer}>
          <Pressable
            onPress={() => {
              setSignupType("email");
              setErrorBanner(null);
            }}
            style={[s.tabButton, signupType === "email" && s.tabButtonActive]}
            accessibilityRole="button"
            accessibilityLabel="Register with email"
            accessibilityState={{ selected: signupType === "email" }}
          >
            <Ionicons
              name="mail-outline"
              size={16}
              color={signupType === "email" ? colors.primary : colors.secondary}
            />
            <Text
              style={[
                s.tabButtonText,
                signupType === "email" && s.tabButtonTextActive,
              ]}
            >
              Email Account
            </Text>
          </Pressable>

          <Pressable
            onPress={() => {
              setSignupType("phone");
              setErrorBanner(null);
            }}
            style={[s.tabButton, signupType === "phone" && s.tabButtonActive]}
            accessibilityRole="button"
            accessibilityLabel="Register with phone"
            accessibilityState={{ selected: signupType === "phone" }}
          >
            <Ionicons
              name="call-outline"
              size={16}
              color={signupType === "phone" ? colors.primary : colors.secondary}
            />
            <Text
              style={[
                s.tabButtonText,
                signupType === "phone" && s.tabButtonTextActive,
              ]}
            >
              Phone Account
            </Text>
          </Pressable>
        </View>

        {/* Error Banner */}
        {errorBanner && (
          <View style={s.errorBanner}>
            <Ionicons name="alert-circle" size={18} color="#EF4444" />
            <Text style={s.errorBannerText}>{errorBanner}</Text>
          </View>
        )}

        <View style={s.form}>
          {signupType === "email" ? (
            <>
              <View style={s.inputContainer}>
                <Text style={s.inputLabel}>PRIMARY EMAIL ADDRESS *</Text>
                <TextInput
                  accessibilityLabel="Primary email address"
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
                <Text style={s.inputLabel}>LINKED MOBILE NUMBER (OPTIONAL)</Text>
                <TextInput
                  accessibilityLabel="Linked mobile number, optional"
                  value={phone}
                  onChangeText={setPhone}
                  placeholder="+91 98765 43210"
                  placeholderTextColor={colors.muted}
                  keyboardType="phone-pad"
                  style={s.input}
                />
              </View>
            </>
          ) : (
            <>
              <View style={s.inputContainer}>
                <Text style={s.inputLabel}>MOBILE PHONE NUMBER *</Text>
                <TextInput
                  accessibilityLabel="Mobile phone number"
                  value={phone}
                  onChangeText={(t) => {
                    setPhone(t);
                    setErrorBanner(null);
                  }}
                  placeholder="+91 98765 43210"
                  placeholderTextColor={colors.muted}
                  keyboardType="phone-pad"
                  style={s.input}
                />
              </View>

              <View style={s.inputContainer}>
                <Text style={s.inputLabel}>RECOVERY EMAIL (OPTIONAL)</Text>
                <TextInput
                  accessibilityLabel="Recovery email, optional"
                  value={email}
                  onChangeText={setEmail}
                  placeholder="you@domain.com"
                  placeholderTextColor={colors.muted}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  style={s.input}
                />
              </View>
            </>
          )}

          <View style={s.inputContainer}>
            <View style={s.labelRow}>
              <Text style={s.inputLabel}>MASTER PASSWORD (8+ CHARACTERS)</Text>
              <Pressable
                onPress={() => setShowPassword(!showPassword)}
                accessibilityRole="button"
                accessibilityLabel={showPassword ? "Hide master password" : "Show master password"}
              >
                <Text style={s.showPasswordText}>
                  {showPassword ? "Hide" : "Show"}
                </Text>
              </Pressable>
            </View>
            <TextInput
              accessibilityLabel="Master password, at least eight characters"
              value={password}
              onChangeText={(t) => {
                setPassword(t);
                setErrorBanner(null);
              }}
              placeholder="••••••••••••"
              placeholderTextColor={colors.muted}
              secureTextEntry={!showPassword}
              style={s.input}
            />
          </View>

          <View style={s.inputContainer}>
            <Text style={s.inputLabel}>CONFIRM MASTER PASSWORD</Text>
            <TextInput
              accessibilityLabel="Confirm master password"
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
            onPress={handleInitialSignup}
            disabled={loading}
            accessibilityRole="button"
            accessibilityLabel={loading ? "Creating private vault" : "Create account and verify with one-time code"}
            style={({ pressed }) => [
              s.button,
              pressed && s.buttonPressed,
              loading && { opacity: 0.7 },
            ]}
          >
            {loading ? (
              <View style={s.loadingRow}>
                <ActivityIndicator size="small" color={colors.onPrimary} />
                <Text style={s.buttonText}>Creating Private Vault…</Text>
              </View>
            ) : (
              <Text style={s.buttonText}>
                Create Account & Verify with OTP
              </Text>
            )}
          </Pressable>

          <Pressable
            onPress={() => router.replace("/auth/login")}
            style={s.switchBtn}
            accessibilityRole="button"
            accessibilityLabel="Go to sign in"
          >
            <Text style={s.switchText}>
              Already have a vault? <Text style={s.switchHighlight}>Sign In</Text>
            </Text>
          </Pressable>
        </View>
      </ScrollView>

      {/* OTP Verification Modal */}
      <Modal
        visible={isVerifyingOtp}
        transparent
        animationType="slide"
        onRequestClose={() => setIsVerifyingOtp(false)}
      >
        <View style={s.modalOverlay}>
          <View style={s.modalCard}>
            <View style={s.modalIconOrb}>
              <Ionicons name="keypad" size={32} color={colors.primary} />
            </View>

            <Text style={s.modalTitle}>Enter Verification Code</Text>
            <Text style={s.modalSubtitle}>
              We sent a 6-digit OTP code to{" "}
              <Text style={s.modalTargetHighlight}>{activeIdentifier}</Text>. Enter it below to activate your account.
            </Text>

            {errorBanner && (
              <View style={[s.errorBanner, { width: "100%", marginBottom: 14 }]}>
                <Ionicons name="alert-circle" size={16} color="#EF4444" />
                <Text style={s.errorBannerText}>{errorBanner}</Text>
              </View>
            )}

            <TextInput
              accessibilityLabel="Six-digit account verification code"
              value={otpCode}
              onChangeText={(t) => {
                setOtpCode(t);
                setErrorBanner(null);
              }}
              placeholder="123456"
              placeholderTextColor={colors.muted}
              keyboardType="number-pad"
              maxLength={6}
              style={[s.input, s.otpInput, { width: "100%", marginBottom: 18 }]}
              autoFocus
            />

            <View style={s.modalActions}>
              <Pressable
                onPress={handleVerifyOtp}
                disabled={loading}
                style={({ pressed }) => [
                  s.modalPrimaryBtn,
                  pressed && { opacity: 0.85 },
                ]}
              >
                {loading ? (
                  <ActivityIndicator size="small" color={colors.onPrimary} />
                ) : (
                  <Text style={s.modalPrimaryBtnText}>
                    Verify & Activate Vault
                  </Text>
                )}
              </Pressable>

              <View style={s.resendRow}>
                {timer > 0 ? (
                  <Text style={s.timerText}>Resend code in {timer}s</Text>
                ) : (
                  <Pressable onPress={handleResendOtp}>
                    <Text style={s.resendText}>Resend OTP Code</Text>
                  </Pressable>
                )}
              </View>

              <Pressable
                onPress={() => setIsVerifyingOtp(false)}
                style={s.modalCancelBtn}
              >
                <Text style={s.modalCancelBtnText}>Cancel</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Account Already Exists Popup Modal */}
      <Modal
        visible={showAlreadyExistsModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowAlreadyExistsModal(false)}
      >
        <View style={s.modalOverlay}>
          <View style={s.modalCard}>
            <View style={[s.modalIconOrb, { backgroundColor: "rgba(245, 158, 11, 0.15)", borderColor: "rgba(245, 158, 11, 0.35)" }]}>
              <Ionicons name="alert" size={32} color="#F59E0B" />
            </View>

            <Text style={s.modalTitle}>Account Already Exists</Text>
            <Text style={s.modalSubtitle}>
              An account with <Text style={s.modalTargetHighlight}>{activeIdentifier}</Text> is already registered. Please sign in with your credentials or request an OTP.
            </Text>

            <View style={s.modalActions}>
              <Pressable
                onPress={navigateToLogin}
                style={({ pressed }) => [
                  s.modalPrimaryBtn,
                  pressed && { opacity: 0.85 },
                ]}
              >
                <Text style={s.modalPrimaryBtnText}>Go to Sign In</Text>
              </Pressable>

              <Pressable
                onPress={() => setShowAlreadyExistsModal(false)}
                style={s.modalCancelBtn}
              >
                <Text style={s.modalCancelBtnText}>Try Another Email/Phone</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Account Created Celebratory Success Modal */}
      <Modal
        visible={showSuccessModal}
        transparent
        animationType="fade"
        onRequestClose={() => {
          setShowSuccessModal(false);
          router.replace("/(tabs)/home");
        }}
      >
        <View style={s.modalOverlay}>
          <View style={s.modalCard}>
            <View style={[s.modalIconOrb, { backgroundColor: "rgba(16, 185, 129, 0.15)", borderColor: "rgba(16, 185, 129, 0.35)" }]}>
              <Ionicons name="checkmark-done" size={36} color={colors.green} />
            </View>

            <Text style={s.modalTitle}>Account Created Successfully! 🎉</Text>
            <Text style={s.modalSubtitle}>
              Welcome to FinanceOS. Your private, isolated financial vault is initialized and ready for real bank syncing.
            </Text>

            <View style={s.modalActions}>
              <Pressable
                onPress={() => {
                  setShowSuccessModal(false);
                  router.replace("/(tabs)/home");
                }}
                style={({ pressed }) => [
                  s.modalPrimaryBtn,
                  { backgroundColor: colors.green },
                  pressed && { opacity: 0.85 },
                ]}
              >
                <Text style={s.modalPrimaryBtnText}>
                  Enter FinanceOS 🚀
                </Text>
              </Pressable>
            </View>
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
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 22,
    paddingVertical: 32,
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
    marginBottom: 20,
  },
  backText: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.text,
  },
  header: {
    alignItems: "center",
    marginBottom: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: "900",
    color: colors.text,
    letterSpacing: -0.5,
    marginTop: 16,
  },
  subtitle: {
    fontSize: 13,
    color: colors.secondary,
    textAlign: "center",
    lineHeight: 20,
    marginTop: 6,
    paddingHorizontal: 12,
  },
  tabContainer: {
    flexDirection: "row",
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 4,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 16,
  },
  tabButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
  },
  tabButtonActive: {
    backgroundColor: colors.backgroundElevated,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tabButtonText: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.secondary,
  },
  tabButtonTextActive: {
    color: colors.primary,
    fontWeight: "900",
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
    marginBottom: 16,
  },
  errorBannerText: {
    flex: 1,
    fontSize: 12,
    fontWeight: "700",
    color: "#EF4444",
    lineHeight: 18,
  },
  form: {
    gap: 14,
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
    height: 52,
    backgroundColor: colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 16,
    fontSize: 15,
    color: colors.text,
  },
  otpInput: {
    fontSize: 22,
    fontWeight: "900",
    letterSpacing: 8,
    textAlign: "center",
  },
  button: {
    height: 54,
    backgroundColor: colors.primary,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 6,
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
    letterSpacing: 0.3,
  },
  loadingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  resendRow: {
    alignItems: "center",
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
  switchBtn: {
    alignSelf: "center",
    paddingVertical: 12,
  },
  switchText: {
    fontSize: 13,
    color: colors.secondary,
    fontWeight: "600",
  },
  switchHighlight: {
    color: colors.primary,
    fontWeight: "900",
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
  modalIconOrb: {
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
  modalTargetHighlight: {
    color: colors.text,
    fontWeight: "900",
  },
  modalActions: {
    width: "100%",
    gap: 10,
  },
  modalPrimaryBtn: {
    height: 50,
    borderRadius: 14,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  modalPrimaryBtnText: {
    fontSize: 14,
    fontWeight: "900",
    color: colors.onPrimary,
  },
  modalCancelBtn: {
    height: 46,
    borderRadius: 14,
    backgroundColor: colors.backgroundElevated,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  modalCancelBtnText: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.secondary,
  },
});
