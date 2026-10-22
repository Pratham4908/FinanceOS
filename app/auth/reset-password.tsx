import { useEffect, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { colors } from "@/constants/theme";
import { supabase } from "@/lib/supabase";

type LinkState = "checking" | "ready" | "invalid";

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default function ResetPassword() {
  const params = useLocalSearchParams<{
    code?: string | string[];
    access_token?: string | string[];
    refresh_token?: string | string[];
    error_description?: string | string[];
  }>();
  const [linkState, setLinkState] = useState<LinkState>("checking");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    const acceptLink = async () => {
      if (!supabase) {
        if (active) setLinkState("invalid");
        return;
      }

      const code = first(params.code);
      const accessToken = first(params.access_token);
      const refreshToken = first(params.refresh_token);
      const linkError = first(params.error_description);

      try {
        if (linkError) throw new Error("This recovery link is invalid or has expired.");
        if (code) {
          const { error } = await supabase.auth.exchangeCodeForSession(code);
          if (error) throw error;
        } else if (accessToken && refreshToken) {
          const { error } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken
          });
          if (error) throw error;
        } else {
          throw new Error("Open the password recovery link from your email to continue.");
        }

        if (active) setLinkState("ready");
      } catch {
        if (active) setLinkState("invalid");
      }
    };

    void acceptLink();
    return () => { active = false; };
  }, [params.access_token, params.code, params.error_description, params.refresh_token]);

  const submit = async () => {
    if (saving) return;
    if (password.length < 8) {
      Alert.alert("Password too short", "Use at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      Alert.alert("Passwords don't match", "Enter the same password twice.");
      return;
    }
    if (!supabase) {
      Alert.alert("Password reset unavailable", "Authentication is not configured.");
      return;
    }

    setSaving(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      Alert.alert("Password updated", "Your new password is ready to use.");
      router.replace("/(tabs)/home");
    } catch (error) {
      Alert.alert(
        "Unable to update password",
        error instanceof Error ? error.message : "Please request a new recovery link and try again."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={s.screen}>
      <Pressable onPress={() => router.replace("/auth/login")} accessibilityRole="button">
        <Text style={s.back}>‹ Sign in</Text>
      </Pressable>
      <Text style={s.title}>Choose a new password</Text>
      <Text style={s.subtitle}>
        {linkState === "checking"
          ? "Verifying your recovery link…"
          : linkState === "invalid"
            ? "This recovery link is invalid or expired. Request a new one to continue."
            : "Use at least 8 characters to secure your account."}
      </Text>
      {linkState === "ready" && (
        <>
          <TextInput
            value={password}
            onChangeText={setPassword}
            editable={!saving}
            placeholder="New password"
            placeholderTextColor={colors.muted}
            secureTextEntry
            autoComplete="new-password"
            textContentType="newPassword"
            style={s.input}
          />
          <TextInput
            value={confirm}
            onChangeText={setConfirm}
            editable={!saving}
            placeholder="Confirm new password"
            placeholderTextColor={colors.muted}
            secureTextEntry
            autoComplete="new-password"
            textContentType="newPassword"
            style={s.input}
          />
          <Pressable
            onPress={() => void submit()}
            disabled={saving}
            accessibilityRole="button"
            style={[s.button, saving && s.disabled]}
          >
            <Text style={s.buttonText}>{saving ? "Updating…" : "Update password"}</Text>
          </Pressable>
        </>
      )}
      {linkState === "invalid" && (
        <Pressable onPress={() => router.replace("/auth/forgot-password")} style={s.button}>
          <Text style={s.buttonText}>Request a new link</Text>
        </Pressable>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background, padding: 24, paddingTop: 65 },
  back: { fontSize: 16, fontWeight: "800", color: colors.primary, marginBottom: 35 },
  title: { fontSize: 30, fontWeight: "900", color: colors.text },
  subtitle: { fontSize: 14, lineHeight: 21, color: colors.secondary, marginTop: 7, marginBottom: 28 },
  input: { height: 54, backgroundColor: "#fff", borderRadius: 15, paddingHorizontal: 16, fontSize: 15, color: colors.text, marginBottom: 12, borderWidth: 1, borderColor: colors.border },
  button: { height: 54, borderRadius: 15, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center", marginTop: 4 },
  disabled: { opacity: 0.65 },
  buttonText: { color: "#fff", fontWeight: "900", fontSize: 15 }
});
