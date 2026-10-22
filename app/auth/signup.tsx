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

export default function Signup() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !password) {
      return Alert.alert("Missing details", "Please enter your email and password.");
    }
    if (password !== confirm) {
      return Alert.alert("Passwords mismatch", "The passwords entered do not match.");
    }
    if (password.length < 8) {
      return Alert.alert("Weak password", "Password must contain at least 8 characters.");
    }

    if (!supabase) {
      return Alert.alert("Local Mode", "Supabase credentials are required to create real accounts.");
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email: trimmedEmail,
        password
      });

      setLoading(false);

      if (error) {
        return Alert.alert("Registration Failed", error.message);
      }

      // If Supabase automatically creates an active session
      if (data?.session && data?.user?.id) {
        useFinanceStore.getState().clearUserData();
        await useFinanceStore.getState().hydrate(data.user.id);
        Alert.alert("Account Created", "Your private financial ledger is ready.", [
          { text: "Launch", onPress: () => router.replace("/(tabs)/home") }
        ]);
      } else {
        Alert.alert(
          "Verification Required",
          "Account created! Please check your email to confirm, then sign in with your credentials.",
          [{ text: "Sign In", onPress: () => router.replace("/auth/login") }]
        );
      }
    } catch (err: any) {
      setLoading(false);
      Alert.alert("Registration Error", err?.message || "An unexpected error occurred.");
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
          <Text style={s.title}>Create Private Account</Text>
          <Text style={s.subtitle}>
            Every user receives a completely isolated, hardware-encrypted personal financial vault.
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
            <Text style={s.inputLabel}>MASTER PASSWORD (8+ CHARS)</Text>
            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder="••••••••••••"
              placeholderTextColor={colors.muted}
              secureTextEntry
              style={s.input}
            />
          </View>

          <View style={s.inputContainer}>
            <Text style={s.inputLabel}>CONFIRM MASTER PASSWORD</Text>
            <TextInput
              value={confirm}
              onChangeText={setConfirm}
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
              {loading ? "Creating Encrypted Vault…" : "Create Account"}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => router.replace("/auth/login")}
            style={s.switchBtn}
          >
            <Text style={s.switchText}>
              Already have an account? <Text style={s.switchHighlight}>Sign In</Text>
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
    paddingHorizontal: 15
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
  switchBtn: {
    alignSelf: "center",
    paddingVertical: 10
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
