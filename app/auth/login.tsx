import { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from "react-native";
import { router } from "expo-router";
import { colors } from "@/constants/theme";
import { supabase } from "@/lib/supabase";
import { useFinanceStore } from "@/lib/store";
import { BrandLogo } from "@/components/BrandLogo";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !password) {
      return Alert.alert("Missing credentials", "Please enter your email and password.");
    }

    if (!supabase) {
      // Local development/guest fallback
      useFinanceStore.getState().clearUserData();
      await useFinanceStore.getState().hydrate();
      return router.replace("/(tabs)/home");
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password
      });

      if (error) {
        setLoading(false);
        return Alert.alert("Authentication Failed", error.message);
      }

      if (data?.user?.id) {
        // Enforce complete account isolation for multi-user safety
        useFinanceStore.getState().clearUserData();
        await useFinanceStore.getState().hydrate(data.user.id);
        void useFinanceStore.getState().refreshTransactions();
      }

      setLoading(false);
      router.replace("/(tabs)/home");
    } catch (err: any) {
      setLoading(false);
      Alert.alert("Sign In Error", err?.message || "An unexpected error occurred.");
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={s.screen}
    >
      <ScrollView
        contentContainerStyle={s.content}
        keyboardShouldPersistTaps="handled"
      >
        <Pressable onPress={() => router.back()} style={s.backBtn}>
          <Text style={s.backText}>‹ Back</Text>
        </Pressable>

        <View style={s.header}>
          <BrandLogo size="lg" />
          <Text style={s.title}>Welcome Back</Text>
          <Text style={s.subtitle}>
            Sign in to access your isolated, encrypted financial ledger.
          </Text>
        </View>

        <View style={s.form}>
          <View style={s.inputContainer}>
            <Text style={s.inputLabel}>EMAIL ADDRESS</Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="you@domain.com"
              placeholderTextColor={colors.muted}
              autoCapitalize="none"
              keyboardType="email-address"
              style={s.input}
            />
          </View>

          <View style={s.inputContainer}>
            <Text style={s.inputLabel}>MASTER PASSWORD</Text>
            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder="••••••••••••"
              placeholderTextColor={colors.muted}
              secureTextEntry
              style={s.input}
            />
          </View>

          <Pressable
            onPress={submit}
            disabled={loading}
            style={({ pressed }) => [
              s.button,
              pressed && s.buttonPressed,
              loading && { opacity: 0.7 }
            ]}
          >
            <Text style={s.buttonText}>
              {loading ? "Authenticating & Decrypting…" : "Sign In"}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => router.push("/auth/forgot-password")}
            style={s.forgotBtn}
          >
            <Text style={s.forgotText}>Forgot your password?</Text>
          </Pressable>

          <View style={s.dividerRow}>
            <View style={s.dividerLine} />
            <Text style={s.dividerText}>OR</Text>
            <View style={s.dividerLine} />
          </View>

          <Pressable
            onPress={() => router.push("/auth/signup")}
            style={s.switchBtn}
          >
            <Text style={s.switchText}>
              Need a separate account? <Text style={s.switchHighlight}>Create Account</Text>
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background
  },
  content: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 26,
    paddingVertical: 40,
    maxWidth: 480,
    width: "100%",
    alignSelf: "center",
  },
  backBtn: {
    alignSelf: "flex-start",
    marginBottom: 20
  },
  backText: {
    fontSize: 16,
    fontWeight: "800",
    color: colors.primary
  },
  header: {
    alignItems: "center",
    marginBottom: 28
  },
  title: {
    fontSize: 28,
    fontWeight: "900",
    color: colors.text,
    letterSpacing: -0.5,
    marginTop: 18
  },
  subtitle: {
    fontSize: 13,
    color: colors.secondary,
    textAlign: "center",
    lineHeight: 19,
    marginTop: 6,
    paddingHorizontal: 20
  },
  form: {
    gap: 16
  },
  inputContainer: {
    gap: 6
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: "800",
    color: colors.navy,
    letterSpacing: 1
  },
  input: {
    height: 52,
    backgroundColor: colors.card,
    borderRadius: 14,
    paddingHorizontal: 16,
    fontSize: 15,
    color: colors.text,
    borderWidth: 1.5,
    borderColor: colors.border
  },
  button: {
    height: 54,
    borderRadius: 15,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 6
  },
  buttonPressed: {
    backgroundColor: colors.primaryDeep,
    transform: [{ scale: 0.98 }]
  },
  buttonText: {
    color: "#FFFFFF",
    fontWeight: "900",
    fontSize: 15,
    letterSpacing: 0.5
  },
  forgotBtn: {
    alignSelf: "center",
    paddingVertical: 6
  },
  forgotText: {
    color: colors.primary,
    fontWeight: "800",
    fontSize: 13
  },
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 10,
    gap: 12
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.border
  },
  dividerText: {
    fontSize: 11,
    fontWeight: "800",
    color: colors.muted
  },
  switchBtn: {
    alignSelf: "center",
    paddingVertical: 4
  },
  switchText: {
    fontSize: 13,
    color: colors.secondary,
    fontWeight: "600"
  },
  switchHighlight: {
    color: colors.red,
    fontWeight: "900"
  }
});
