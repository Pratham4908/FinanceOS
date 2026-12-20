import React, { useEffect, useMemo, useState } from "react";
import {
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ThemeColors, useTheme } from "@/constants/theme";
import { safeGoBack } from "@/lib/navigationBack";
import { saveUserPreferences } from "@/lib/cloud";
import { readSecureLedger, writeSecureLedger } from "@/lib/secureLedgerStorage";
import { useFinanceStore } from "@/lib/store";

const ALERT_PREFS_KEY = "financeos_alert_prefs_v1";

type AlertPrefs = {
  budgetAlerts: boolean;
  anomalyAlerts: boolean;
  recurringReminders: boolean;
  reconciliationNotices: boolean;
};

const DEFAULT_ALERT_PREFS: AlertPrefs = {
  budgetAlerts: true,
  anomalyAlerts: true,
  recurringReminders: true,
  reconciliationNotices: true,
};

export default function AlertsScreen() {
  const { colors, isLight } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors, isLight]);
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);
  const [showPrefs, setShowPrefs] = useState(false);
  const [prefs, setPrefs] = useState<AlertPrefs>(DEFAULT_ALERT_PREFS);
  const { alerts, refreshAlerts, markAlertRead } = useFinanceStore();

  useEffect(() => {
    void readSecureLedger<Partial<AlertPrefs>>(ALERT_PREFS_KEY)
      .then(({ data }) => {
        if (data) setPrefs({ ...DEFAULT_ALERT_PREFS, ...data });
      })
      .catch(() => {});
  }, []);

  const updateAlertPref = async (key: keyof AlertPrefs, value: boolean) => {
    const next = { ...prefs, [key]: value };
    setPrefs(next);
    await writeSecureLedger(ALERT_PREFS_KEY, next).catch(() => {});
    void saveUserPreferences({ notificationPrefs: next }).catch(() => {});
    void refreshAlerts();
  };

  const refresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      await refreshAlerts();
    } finally {
      setRefreshing(false);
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
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={refresh}
          tintColor={colors.primary}
          colors={[colors.primary]}
        />
      }
    >
      <View style={s.head}>
        <Pressable
          style={s.backBtn}
          hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
          onPress={() => safeGoBack("/finance-more")}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Ionicons name="arrow-back" size={20} color={colors.text} />
        </Pressable>

        <View style={{ flex: 1, minWidth: 0, marginLeft: 12, marginRight: 8 }}>
          <Text style={s.title} numberOfLines={1}>Alerts & Notifications</Text>
          <Text style={s.sub} numberOfLines={2}>Alerts generated from records saved in this app</Text>
        </View>

        <Pressable
          style={s.backBtn}
          onPress={() => setShowPrefs((prev) => !prev)}
          accessibilityRole="button"
          accessibilityLabel="Notification preferences"
        >
          <Ionicons name="options-outline" size={20} color={colors.primary} />
        </Pressable>
      </View>

      {showPrefs && (
        <View style={[s.card, { flexDirection: "column", gap: 10 }]}>
          <Text style={s.name}>Notification Preferences</Text>
          {(
            [
              { key: "budgetAlerts", label: "Budget Limit Warnings" },
              { key: "anomalyAlerts", label: "Unusual Spending Spikes" },
              { key: "recurringReminders", label: "Upcoming Recurring Bills" },
              { key: "reconciliationNotices", label: "Voice / SMS Duplicate Notices" },
            ] as const
          ).map((item) => (
            <View key={item.key} style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
              <Text style={[s.msg, { flex: 1, marginTop: 0, color: colors.text, fontWeight: "700" }]}>{item.label}</Text>
              <Switch value={prefs[item.key]} onValueChange={(val) => void updateAlertPref(item.key, val)} />
            </View>
          ))}
        </View>
      )}

      {alerts.map((a) => (
        <Pressable
          key={a.id}
          onPress={() => markAlertRead(a.id)}
          style={[s.card, !a.read && s.unread]}
        >
          <View
            style={[
              s.icon,
              {
                backgroundColor:
                  a.severity === "critical"
                    ? "rgba(244, 63, 94, 0.15)"
                    : "rgba(56, 189, 248, 0.15)",
              },
            ]}
          >
            <Ionicons
              name={
                a.severity === "critical"
                  ? "alert-circle-outline"
                  : "warning-outline"
              }
              size={20}
              color={a.severity === "critical" ? colors.rose : colors.primary}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.name}>{a.title}</Text>
            <Text style={s.msg}>{a.message}</Text>
            <Text style={s.meta}>
              {new Date(a.createdAt).toLocaleString("en-IN")}
            </Text>
          </View>
        </Pressable>
      ))}

      {!alerts.length && (
        <View style={s.empty}>
          <Ionicons
            name="checkmark-circle-outline"
            size={38}
            color={colors.green}
          />
          <Text style={s.emptyT}>No alerts right now</Text>
          <Text style={s.msg}>
            New alerts appear here when the app's local checks find something to review.
          </Text>
        </View>
      )}
    </ScrollView>
  );
}

const createStyles = (colors: ThemeColors) => StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: 20,
    maxWidth: 800,
    width: "100%",
    alignSelf: "center",
  },
  head: {
    flexDirection: "row",
    alignItems: "center",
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
  title: {
    fontSize: 26,
    fontWeight: "900",
    color: colors.text,
  },
  sub: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.secondary,
    marginTop: 2,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: 18,
    padding: 16,
    flexDirection: "row",
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  unread: {
    borderColor: colors.primary,
    backgroundColor: "rgba(56, 189, 248, 0.05)",
  },
  icon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 14,
  },
  name: {
    fontSize: 14,
    fontWeight: "900",
    color: colors.text,
  },
  msg: {
    fontSize: 12,
    color: colors.secondary,
    lineHeight: 18,
    marginTop: 4,
  },
  meta: {
    fontSize: 10,
    color: colors.muted,
    marginTop: 6,
  },
  empty: {
    backgroundColor: colors.card,
    borderRadius: 20,
    padding: 30,
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.border,
    marginTop: 20,
  },
  emptyT: {
    fontSize: 16,
    fontWeight: "900",
    color: colors.text,
    marginTop: 10,
  },
});
