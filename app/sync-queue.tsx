import React, { useEffect, useState } from "react";
import {
  Platform,
  Pressable,
  RefreshControl,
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
import { loadSyncQueue, SyncOperation } from "@/lib/syncQueue";
import { processSyncQueue } from "@/lib/syncEngine";

export default function SyncQueue() {
  const insets = useSafeAreaInsets();
  const [q, setQ] = useState<SyncOperation[]>([]);
  const [busy, setBusy] = useState(false);

  const refresh = async () => setQ(await loadSyncQueue());

  useEffect(() => {
    void refresh();
  }, []);

  const retry = async () => {
    setBusy(true);
    try {
      await processSyncQueue();
      await refresh();
    } finally {
      setBusy(false);
    }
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
      refreshControl={
        <RefreshControl
          refreshing={busy}
          onRefresh={retry}
          tintColor={colors.primary}
          colors={[colors.primary]}
        />
      }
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
        <TouchableOpacity style={s.retryBtn} onPress={retry} disabled={busy}>
          <Ionicons name="sync-outline" size={18} color={colors.primary} />
          <Text style={s.retryBtnText}>{busy ? "Syncing..." : "Process Queue"}</Text>
        </TouchableOpacity>
      </View>

      <Text style={s.t}>Sync Queue</Text>
      <Text style={s.sub}>Offline changes waiting to reach your encrypted cloud backup.</Text>

      {q.map((x) => (
        <View style={s.card} key={x.id}>
          <View style={s.icon}>
            <Ionicons
              name={x.action === "delete" ? "trash-outline" : "cloud-upload-outline"}
              size={19}
              color={colors.primary}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.name}>
              {x.entity} · {x.action}
            </Text>
            <Text style={s.meta}>
              Attempts {x.attempts} · {new Date(x.createdAt).toLocaleString("en-IN")}
            </Text>
            {x.lastError ? <Text style={s.error}>{x.lastError}</Text> : null}
          </View>
        </View>
      ))}

      {!q.length && (
        <View style={s.empty}>
          <Ionicons name="checkmark-circle-outline" size={40} color={colors.green} />
          <Text style={s.emptyT}>Queue is Clear</Text>
          <Text style={s.emptySub}>All financial transactions & ledger items are fully synchronized.</Text>
        </View>
      )}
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
  retryBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: colors.lightBlue,
    borderWidth: 1,
    borderColor: "rgba(56, 189, 248, 0.25)",
  },
  retryBtnText: {
    fontSize: 12,
    fontWeight: "800",
    color: colors.primary,
  },
  t: {
    fontSize: 28,
    fontWeight: "900",
    color: colors.text,
    letterSpacing: -0.3,
  },
  sub: {
    fontSize: 13,
    color: colors.secondary,
    marginTop: 4,
    marginBottom: 20,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.lightBlue,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  name: {
    fontSize: 14,
    fontWeight: "800",
    color: colors.text,
  },
  meta: {
    fontSize: 11,
    color: colors.secondary,
    marginTop: 3,
  },
  error: {
    fontSize: 11,
    color: colors.red,
    marginTop: 4,
    fontWeight: "600",
  },
  empty: {
    backgroundColor: colors.card,
    borderRadius: 20,
    padding: 32,
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.border,
    marginTop: 10,
  },
  emptyT: {
    fontWeight: "900",
    fontSize: 18,
    color: colors.text,
    marginTop: 12,
  },
  emptySub: {
    fontSize: 12,
    color: colors.secondary,
    textAlign: "center",
    marginTop: 6,
    lineHeight: 18,
  },
});
