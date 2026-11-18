import React, { useState } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors } from "@/constants/theme";

const items = [
  "Fresh install on Android 14/15 phone",
  "Email signup & verification",
  "Email sign in & session hydration",
  "Password reset workflow",
  "App starts without a separate FinanceOS unlock prompt",
  "Create manual bank account",
  "Add expense & income transactions",
  "Edit & delete transaction",
  "Transfer between accounts",
  "Set monthly budget & check progress",
  "Create financial savings goal",
  "Add real estate/vehicle asset",
  "Add loan/credit card liability",
  "Add stock/MF holding in Demat",
  "Net-worth snapshot & analytics",
  "Import bank statement (CSV/PDF)",
  "Track SMS alert parsing",
  "Verify PAN with ITD API",
  "Link bank via Account Aggregator",
  "Offline transaction persistence",
  "Sync queue retry on reconnect",
  "Cloud sync with Supabase",
  "Realtime ledger update on edit",
  "Sign out & re-open vault",
  "Cross-platform Web desktop responsiveness",
  "Cross-platform iOS native layout",
];

export default function DeviceQA() {
  const insets = useSafeAreaInsets();
  const [checked, setChecked] = useState<Record<number, boolean>>({});

  const toggle = (idx: number) => {
    setChecked((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  return (
    <ScrollView
      style={s.v}
      contentContainerStyle={[
        s.c,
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
          <Ionicons name="phone-portrait-outline" size={20} color={colors.primary} />
        </View>
      </View>

      <Text style={s.t}>Device Quality Assurance</Text>
      <Text style={s.sub}>Real-device interactive checklist across Android, iOS & Web.</Text>

      {items.map((x, i) => {
        const isDone = !!checked[i];
        return (
          <Pressable
            style={({ pressed }) => [s.row, pressed && s.rowPressed]}
            key={x}
            onPress={() => toggle(i)}
          >
            <View style={[s.n, isDone && s.nDone]}>
              <Text style={[s.nt, isDone && s.ntDone]}>{i + 1}</Text>
            </View>
            <Text style={[s.name, isDone && s.nameDone]}>{x}</Text>
            <Ionicons
              name={isDone ? "checkmark-circle" : "ellipse-outline"}
              size={22}
              color={isDone ? colors.green : colors.muted}
            />
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  v: {
    flex: 1,
    backgroundColor: colors.background,
  },
  c: {
    padding: 20,
    maxWidth: 800,
    width: "100%",
    alignSelf: "center",
  },
  topNav: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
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
  t: {
    fontSize: 28,
    fontWeight: "900",
    color: colors.text,
    letterSpacing: -0.3,
  },
  sub: {
    fontSize: 13,
    lineHeight: 18,
    color: colors.secondary,
    marginTop: 4,
    marginBottom: 20,
  },
  row: {
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  rowPressed: {
    opacity: 0.8,
  },
  n: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: colors.lightBlue,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  nDone: {
    backgroundColor: "rgba(16, 185, 129, 0.15)",
  },
  nt: {
    fontSize: 11,
    fontWeight: "900",
    color: colors.primary,
  },
  ntDone: {
    color: colors.green,
  },
  name: {
    flex: 1,
    fontSize: 13,
    fontWeight: "700",
    color: colors.text,
  },
  nameDone: {
    color: colors.secondary,
    textDecorationLine: "line-through",
  },
});
