import React from "react";
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors } from "@/constants/theme";
import { useFinanceStore } from "@/lib/store";

export default function Automation() {
  const insets = useSafeAreaInsets();
  const { runAutomations } = useFinanceStore();
  const [running, setRunning] = React.useState(false);

  const handleRun = async () => {
    if (running) return;
    setRunning(true);
    try {
      await runAutomations();
      Alert.alert(
        "Automation Complete",
        "Local recurring rules, snapshots, and alerts were processed."
      );
    } catch {
      Alert.alert(
        "Automation Failed",
        "Finance OS could not finish the local automation run. Your saved records remain available."
      );
    } finally {
      setRunning(false);
    }
  };

  return (
    <ScrollView
      style={s.screen}
      contentContainerStyle={[
        s.content,
        {
          paddingTop: Math.max(insets.top, Platform.OS === "web" ? 24 : 16) + 12,
          paddingBottom: Math.max(insets.bottom, 20) + 50,
        },
      ]}
    >
      <View style={s.topNav}>
        <TouchableOpacity
          style={s.backBtn}
          onPress={() => {
            if (router.canGoBack()) {
              router.back();
            } else {
              router.replace("/(tabs)/home");
            }
          }}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Ionicons name="arrow-back" size={20} color={colors.text} />
        </TouchableOpacity>
        <View style={s.headerIconSmall}>
          <Ionicons name="flash-outline" size={20} color={colors.primary} />
        </View>
      </View>

      <View style={s.icon}>
        <Ionicons name="flash-outline" size={28} color={colors.primary} />
      </View>

      <Text style={s.title}>Automation</Text>
      <Text style={s.desc}>
        Finance OS automatically captures your daily net-worth snapshot, processes due recurring rules, and refreshes predictive alerts in the background.
      </Text>

      <Pressable style={[s.btn, running && { opacity: 0.7 }]} onPress={() => void handleRun()} disabled={running}>
        {running ? <ActivityIndicator color="#fff" /> : null}
        <Text style={s.btnText}>{running ? "Running automations…" : "Run automations now"}</Text>
      </Pressable>

      <View style={s.noteCard}>
        <Ionicons name="shield-checkmark-outline" size={18} color={colors.primary} />
        <Text style={s.noteText}>
          Automation tasks run against records saved in this app. Finance OS does not need your bank password, UPI PIN, OTP, or CVV.
        </Text>
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: 24,
    maxWidth: 800,
    width: "100%",
    alignSelf: "center",
  },
  topNav: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 20,
  },
  backBtn: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  headerIconSmall: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: colors.lightBlue,
    alignItems: "center",
    justifyContent: "center",
  },
  icon: {
    width: 62,
    height: 62,
    borderRadius: 20,
    backgroundColor: colors.lightBlue,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  title: {
    fontSize: 30,
    fontWeight: "900",
    color: colors.text,
  },
  desc: {
    fontSize: 14,
    color: colors.secondary,
    lineHeight: 22,
    marginTop: 8,
  },
  btn: {
    height: 52,
    borderRadius: 15,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 24,
  },
  btnText: {
    color: "#fff",
    fontWeight: "900",
    fontSize: 15,
  },
  noteCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: colors.lightBlue,
    borderRadius: 15,
    padding: 16,
    gap: 10,
    marginTop: 20,
  },
  noteText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
    color: colors.deepBlue,
  },
});
