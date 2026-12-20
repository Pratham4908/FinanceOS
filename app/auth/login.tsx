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
import { supabase } from "@/lib/supabase";
import { useFinanceStore, getActiveUserId } from "@/lib/store";
import { BrandLogo } from "@/components/BrandLogo";
import { resolveAuthRouteIdentity } from "@/lib/authPrefill";
import {
  signInWithEmail,
  signInWithPhone,
  sendLoginOtp,
  verifyLoginOtp,
  isValidEmail,
  isValidPhone,
  normalizePhone,
  isUserNotFoundError,
} from "@/lib/auth";

type LoginMode = "password" | "otp";
type AuthType = "email" | "phone";

export default function Login() {
  const { colors, isLight } = useTheme();
  const insets = useSafeAreaInsets();
  const s = useMemo(() => createStyles(colors), [colors, isLight]);
  const params = useLocalSearchParams<{
    prefill?: string;
    mode?: string;
    type?: string;
  }>();
  const initialIdentity = resolveAuthRouteIdentity(params.type, params.prefill);
  const [authType, setAuthType] = useState<AuthType>(initialIdentity.type);
  const [loginMode, setLoginMode] = useState<LoginMode>("password");

  const [email, setEmail] = useState(initialIdentity.email);
  const [phone, setPhone] = useState(initialIdentity.phone);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // OTP State
  const [otpCode, setOtpCode] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [timer, setTimer] = useState(0);

  // UI Feedback & Modals
  const [loading, setLoading] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);
  const [showNotFoundModal, setShowNotFoundModal] = useState(false);

  useEffect(() => {
    let interval: any;
    if (timer > 0) {
      interval = setInterval(() => setTimer((t) => t - 1), 1000);
    }
    return () => clearInterval(interval);
  }, [timer]);

  const activeIdentifier = authType === "email" ? email.trim() : phone.trim();

  const handlePasswordLogin = async () => {
    setErrorBanner(null);
    setSuccessBanner(null);

    if (authType === "email") {
      const trimmedEmail = email.trim().toLowerCase();
      if (!trimmedEmail) {
        setErrorBanner("Please enter your email address.");
        return;
      }
      if (!isValidEmail(trimmedEmail)) {
        setErrorBanner("Please enter a valid email address (e.g. name@domain.com).");
        return;
      }
      if (!password) {
        setErrorBanner("Please enter your master password.");
        return;
      }

      setLoading(true);
      try {
        const data = await signInWithEmail(trimmedEmail, password);
        if (data?.user?.id) {
          const prevUid = getActiveUserId();
          if (prevUid && prevUid !== data.user.id) {
            useFinanceStore.getState().clearUserData();
          }
          if (getActiveUserId() !== data.user.id || !useFinanceStore.getState().hydrated) {
            await useFinanceStore.getState().hydrate(data.user.id);
            void useFinanceStore.getState().refreshTransactions();
          }
        }
        setLoading(false);
        router.replace("/(tabs)/home");
      } catch (err: any) {
        setLoading(false);
        if (isUserNotFoundError(err)) {
          setErrorBanner("No account found for this email (or incorrect password).");
          setShowNotFoundModal(true);
        } else {
          setErrorBanner(err?.message || "Authentication failed. Please verify your credentials.");
        }
      }
    } else {
      // Phone password login
      const cleanPhone = phone.trim();
      if (!cleanPhone || !isValidPhone(cleanPhone)) {
        setErrorBanner("Please enter a valid phone number with country code (e.g. +91 9876543210).");
        return;
      }
      if (!password) {
        setErrorBanner("Please enter your master password.");
        return;
      }

      setLoading(true);
      try {
        const formatted = normalizePhone(cleanPhone);
        const data = await signInWithPhone(formatted, password);
        if (data?.user?.id) {
          const prevUid = getActiveUserId();
          if (prevUid && prevUid !== data.user.id) {
            useFinanceStore.getState().clearUserData();
          }
          if (getActiveUserId() !== data.user.id || !useFinanceStore.getState().hydrated) {
            await useFinanceStore.getState().hydrate(data.user.id);
            void useFinanceStore.getState().refreshTransactions();
          }
        }
        setLoading(false);
        router.replace("/(tabs)/home");
      } catch (err: any) {
        setLoading(false);
        if (isUserNotFoundError(err)) {
          setErrorBanner("No account found for this phone number (or incorrect password).");
          setShowNotFoundModal(true);
        } else {
          setErrorBanner(err?.message || "Sign in failed. Check your phone number and password.");
        }
      }
    }
  };

  const handleSendOtp = async () => {
    setErrorBanner(null);
    setSuccessBanner(null);

    if (authType === "email") {
      const trimmedEmail = email.trim().toLowerCase();
      if (!trimmedEmail || !isValidEmail(trimmedEmail)) {
        setErrorBanner("Enter a valid email address to receive your login code.");
        return;
      }

      setLoading(true);
      try {
        await sendLoginOtp({ email: trimmedEmail });
        setOtpSent(true);
        setTimer(30);
        setSuccessBanner(`Login verification code sent to ${trimmedEmail}`);
      } catch (err: any) {
        if (isUserNotFoundError(err)) {
          setErrorBanner(`No account registered with ${trimmedEmail}.`);
          setShowNotFoundModal(true);
        } else {
          setErrorBanner(err?.message || "Unable to send login code. Please try password login.");
        }
      } finally {
        setLoading(false);
      }
    } else {
      const cleanPhone = phone.trim();
      if (!cleanPhone || !isValidPhone(cleanPhone)) {
        setErrorBanner("Enter a valid phone number to receive your login OTP.");
        return;
      }

      setLoading(true);
      try {
        const formatted = normalizePhone(cleanPhone);
        await sendLoginOtp({ phone: formatted });
        setOtpSent(true);
        setTimer(30);
        setSuccessBanner(`Login OTP dispatched to ${formatted}`);
      } catch (err: any) {
        if (isUserNotFoundError(err)) {
          setErrorBanner(`No account registered with ${cleanPhone}.`);
          setShowNotFoundModal(true);
        } else {
          setErrorBanner(err?.message || "Unable to send SMS code. Please try password login.");
        }
      } finally {
        setLoading(false);
      }
    }
  };

  const handleVerifyOtp = async () => {
    if (!otpCode.trim() || otpCode.trim().length < 6) {
      setErrorBanner("Please enter the 6-digit verification code received.");
      return;
    }

    setLoading(true);
    setErrorBanner(null);

    try {
      let data: any;
      if (authType === "email") {
        data = await verifyLoginOtp({
          email: email.trim().toLowerCase(),
          token: otpCode.trim(),
        });
      } else {
        data = await verifyLoginOtp({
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
          void useFinanceStore.getState().refreshTransactions();
        }
      }
      setLoading(false);
      router.replace("/(tabs)/home");
    } catch (err: any) {
      setLoading(false);
      setErrorBanner(err?.message || "Invalid or expired verification code. Please request a new one.");
    }
  };

  const navigateToSignup = () => {
    setShowNotFoundModal(false);
    router.push({
      pathname: "/auth/signup",
      params: {
        prefill: activeIdentifier,
        type: authType,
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
          accessibilityLabel="Back to previous screen"
        >
          <Ionicons name="arrow-back" size={20} color={colors.text} />
          <Text style={s.backText}>Back</Text>
        </Pressable>

        <View style={s.header}>
          <BrandLogo size="lg" />
          <Text style={s.title}>Welcome Back</Text>
          <Text style={s.subtitle}>
            Sign in to access your private account records.
          </Text>
        </View>

        {/* Auth Type Switcher: Email vs Phone */}
        <View style={s.tabContainer}>
          <Pressable
            onPress={() => {
              setAuthType("email");
              setErrorBanner(null);
              setOtpSent(false);
            }}
            style={[s.tabButton, authType === "email" && s.tabButtonActive]}
            accessibilityRole="button"
            accessibilityLabel="Sign in with email"
            accessibilityState={{ selected: authType === "email" }}
          >
            <Ionicons
              name="mail-outline"
              size={16}
              color={authType === "email" ? colors.primary : colors.secondary}
            />
            <Text
              style={[
                s.tabButtonText,
                authType === "email" && s.tabButtonTextActive,
              ]}
            >
              Email Address
            </Text>
          </Pressable>

          <Pressable
            onPress={() => {
              setAuthType("phone");
              setErrorBanner(null);
              setOtpSent(false);
            }}
            style={[s.tabButton, authType === "phone" && s.tabButtonActive]}
            accessibilityRole="button"
            accessibilityLabel="Sign in with phone"
            accessibilityState={{ selected: authType === "phone" }}
          >
            <Ionicons
              name="call-outline"
              size={16}
              color={authType === "phone" ? colors.primary : colors.secondary}
            />
            <Text
              style={[
                s.tabButtonText,
                authType === "phone" && s.tabButtonTextActive,
              ]}
            >
              Phone Number
            </Text>
          </Pressable>
        </View>

        {/* Login Method Toggle: Password vs OTP */}
        <View style={s.modeSelector}>
          <Pressable
            onPress={() => {
              setLoginMode("password");
              setErrorBanner(null);
            }}
            style={[s.modePill, loginMode === "password" && s.modePillActive]}
            accessibilityRole="button"
            accessibilityLabel="Password login"
            accessibilityState={{ selected: loginMode === "password" }}
          >
            <Text
              style={[
                s.modePillText,
                loginMode === "password" && s.modePillTextActive,
              ]}
            >
              Password Login
            </Text>
          </Pressable>

          <Pressable
            onPress={() => {
              setLoginMode("otp");
              setErrorBanner(null);
            }}
            style={[s.modePill, loginMode === "otp" && s.modePillActive]}
            accessibilityRole="button"
            accessibilityLabel="One-time code login"
            accessibilityState={{ selected: loginMode === "otp" }}
          >
            <Text
              style={[
                s.modePillText,
                loginMode === "otp" && s.modePillTextActive,
              ]}
            >
              OTP Code Login
            </Text>
          </Pressable>
        </View>

        {/* Error / Warning Alert Banner */}
        {errorBanner && (
          <View style={s.errorBanner}>
            <Ionicons name="alert-circle" size={18} color="#EF4444" />
            <Text style={s.errorBannerText}>{errorBanner}</Text>
          </View>
        )}

        {/* Success Alert Banner */}
        {successBanner && (
          <View style={s.successBanner}>
            <Ionicons name="checkmark-circle" size={18} color={colors.green} />
            <Text style={s.successBannerText}>{successBanner}</Text>
          </View>
        )}

        {/* Form Body */}
        <View style={s.form}>
          {authType === "email" ? (
            <View style={s.inputContainer}>
              <Text style={s.inputLabel}>EMAIL ADDRESS</Text>
              <TextInput
                accessibilityLabel="Email address"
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
          ) : (
            <View style={s.inputContainer}>
              <Text style={s.inputLabel}>MOBILE PHONE NUMBER</Text>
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
          )}

          {loginMode === "password" ? (
            <>
              <View style={s.inputContainer}>
                <View style={s.labelRow}>
                  <Text style={s.inputLabel}>MASTER PASSWORD</Text>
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
                  accessibilityLabel="Master password"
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

              <Pressable
                onPress={handlePasswordLogin}
                disabled={loading}
                accessibilityRole="button"
                accessibilityLabel={loading ? "Signing in" : "Sign in to vault"}
                style={({ pressed }) => [
                  s.button,
                  pressed && s.buttonPressed,
                  loading && { opacity: 0.7 },
                ]}
              >
                {loading ? (
                  <View style={s.loadingRow}>
                    <ActivityIndicator size="small" color={colors.onPrimary} />
                    <Text style={s.buttonText}>Authenticating…</Text>
                  </View>
                ) : (
                  <Text style={s.buttonText}>Sign In to Vault</Text>
                )}
              </Pressable>

              <Pressable
                onPress={() => router.push("/auth/forgot-password")}
                style={s.forgotBtn}
                accessibilityRole="button"
                accessibilityLabel="Reset your password"
              >
                <Text style={s.forgotText}>Forgot your password?</Text>
              </Pressable>
            </>
          ) : (
            <>
              {/* OTP Login Flow */}
              {!otpSent ? (
                <Pressable
                  onPress={handleSendOtp}
                  disabled={loading}
                  accessibilityRole="button"
                  accessibilityLabel={loading ? "Sending one-time login code" : "Send one-time login code"}
                  style={({ pressed }) => [
                    s.button,
                    pressed && s.buttonPressed,
                    loading && { opacity: 0.7 },
                  ]}
                >
                  {loading ? (
                    <View style={s.loadingRow}>
                      <ActivityIndicator size="small" color={colors.onPrimary} />
                      <Text style={s.buttonText}>Dispatching Code…</Text>
                    </View>
                  ) : (
                    <Text style={s.buttonText}>
                      Send One-Time Login Code
                    </Text>
                  )}
                </Pressable>
              ) : (
                <>
                  <View style={s.inputContainer}>
                    <Text style={s.inputLabel}>ENTER 6-DIGIT VERIFICATION CODE</Text>
                    <TextInput
                  accessibilityLabel="Six-digit one-time code"
                      value={otpCode}
                      onChangeText={(t) => {
                        setOtpCode(t);
                        setErrorBanner(null);
                      }}
                      placeholder="123456"
                      placeholderTextColor={colors.muted}
                      keyboardType="number-pad"
                      maxLength={6}
                      style={[s.input, s.otpInput]}
                    />
                  </View>

                  <Pressable
                    onPress={handleVerifyOtp}
                    disabled={loading}
                    accessibilityRole="button"
                    accessibilityLabel={loading ? "Verifying code" : "Verify code and access vault"}
                    style={({ pressed }) => [
                      s.button,
                      pressed && s.buttonPressed,
                      loading && { opacity: 0.7 },
                    ]}
                  >
                    {loading ? (
                      <View style={s.loadingRow}>
                        <ActivityIndicator size="small" color={colors.onPrimary} />
                        <Text style={s.buttonText}>Verifying…</Text>
                      </View>
                    ) : (
                      <Text style={s.buttonText}>Verify & Access Vault</Text>
                    )}
                  </Pressable>

                  <View style={s.resendRow}>
                    {timer > 0 ? (
                      <Text style={s.timerText}>
                        Resend code in {timer}s
                      </Text>
                    ) : (
                      <Pressable
                        onPress={handleSendOtp}
                        accessibilityRole="button"
                        accessibilityLabel="Resend one-time login code"
                      >
                        <Text style={s.resendText}>Resend Login Code</Text>
                      </Pressable>
                    )}
                  </View>
                </>
              )}
            </>
          )}

          <View style={s.dividerRow}>
            <View style={s.dividerLine} />
            <Text style={s.dividerText}>NEW TO FINANCEOS?</Text>
            <View style={s.dividerLine} />
          </View>

          <Pressable
            onPress={() =>
              router.push({
                pathname: "/auth/signup",
                params: {
                  prefill: activeIdentifier,
                  type: authType,
                },
              })
            }
            accessibilityRole="button"
            accessibilityLabel="Create a new FinanceOS account"
            style={s.switchBtn}
          >
            <Text style={s.switchText}>
              Need a new private ledger?{" "}
              <Text style={s.switchHighlight}>Create Account</Text>
            </Text>
          </Pressable>
        </View>
      </ScrollView>

      {/* Account Not Found Popup Modal */}
      <Modal
        visible={showNotFoundModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowNotFoundModal(false)}
      >
        <View style={s.modalOverlay}>
          <View style={s.modalCard}>
            <View style={s.modalIconOrb}>
              <Ionicons name="person-add" size={32} color={colors.primary} />
            </View>

            <Text style={s.modalTitle}>No Account Found</Text>
            <Text style={s.modalSubtitle}>
              We couldn't find an existing vault for{" "}
              <Text style={s.modalTargetHighlight}>
                {activeIdentifier || "this credential"}
              </Text>
              . Would you like to create a new Finance OS account right now?
            </Text>

            <View style={s.modalActions}>
              <Pressable
                onPress={navigateToSignup}
                style={({ pressed }) => [
                  s.modalPrimaryBtn,
                  pressed && { opacity: 0.85 },
                ]}
              >
                <Text style={s.modalPrimaryBtnText}>Create Free Account</Text>
              </Pressable>

              <Pressable
                onPress={() => setShowNotFoundModal(false)}
                style={s.modalCancelBtn}
              >
                <Text style={s.modalCancelBtnText}>Check Details Again</Text>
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
    marginBottom: 12,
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
  modeSelector: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 18,
  },
  modePill: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    alignItems: "center",
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  modePillActive: {
    borderColor: colors.primary,
    backgroundColor: `${colors.primary}12`,
  },
  modePillText: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.secondary,
  },
  modePillTextActive: {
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
  successBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "rgba(16, 185, 129, 0.12)",
    borderWidth: 1,
    borderColor: "rgba(16, 185, 129, 0.35)",
    padding: 12,
    borderRadius: 12,
    marginBottom: 16,
  },
  successBannerText: {
    flex: 1,
    fontSize: 12,
    fontWeight: "700",
    color: colors.green,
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
  forgotBtn: {
    alignSelf: "center",
    paddingVertical: 8,
  },
  forgotText: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.primary,
  },
  resendRow: {
    alignItems: "center",
    paddingVertical: 6,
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
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 12,
    gap: 12,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.border,
  },
  dividerText: {
    fontSize: 10,
    fontWeight: "800",
    color: colors.muted,
    letterSpacing: 0.5,
  },
  switchBtn: {
    alignSelf: "center",
    paddingVertical: 4,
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
