import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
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
import { ThemeColors, useTheme } from "@/constants/theme";
import { useFinanceStore } from "@/lib/store";
import { pickTextFile, shareTextFile } from "@/lib/fileTransfer";
import { csvToTransactions, validateBackup } from "@/lib/io";
import { pullAll, replaceCloudSnapshot } from "@/lib/cloud";
import { isSupabaseConfigured } from "@/lib/supabase";
import { showAlert, confirmAction } from "@/lib/dialog";

export default function Data() {
  const { colors, isLight } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors, isLight]);
  const insets = useSafeAreaInsets();
  const { exportJSON, exportCSV, importTransactions, importBackup, syncFromCloud } = useFinanceStore();
  const [restoringCloud, setRestoringCloud] = useState(false);

  const exportJSONFile = async () => {
    const ok = await shareTextFile("finance-os-backup.json", exportJSON(), "application/json");
    if (!ok) showAlert("Sharing unavailable", "Install/configure Expo file sharing to export.");
  };

  const exportCSVFile = async () => {
    const ok = await shareTextFile("finance-os-transactions.csv", exportCSV(), "text/csv");
    if (!ok) showAlert("Sharing unavailable", "Install/configure Expo file sharing to export.");
  };

  const importFile = async () => {
    const text = await pickTextFile();
    if (!text) return;
    let data: unknown;
    try {
      data = JSON.parse(text);
    } catch {
      data = undefined;
    }
    if (data !== undefined) {
      if (!validateBackup(data)) {
        showAlert("Import Error", "The JSON file is not a valid Finance OS backup.");
        return;
      }
      const ok = importBackup(data);
      if (!ok) {
        showAlert("Import Failed", "The backup could not be applied.");
        return;
      }
      if (isSupabaseConfigured()) {
        try {
          await replaceCloudSnapshot(useFinanceStore.getState());
          showAlert("Import Complete", "Your backup was restored locally and synced to cloud.");
          return;
        } catch {
          showAlert("Restored Locally", "Your backup was restored on this device. Cloud upload will retry on next sync.");
          return;
        }
      }
      showAlert("Import Complete", "Your backup was restored locally.");
      return;
    }
    const rows = csvToTransactions(text);
    const n = importTransactions(rows);
    showAlert(
      "CSV Import",
      rows.length > 0
        ? `${n} new transactions imported. Check account IDs and duplicates if none were added.`
        : "No valid transaction rows found. Check the supported CSV columns and values."
    );
  };

  const restoreCloud = async () => {
    if (!isSupabaseConfigured()) {
      showAlert("Cloud restore unavailable", "Cloud sync is not configured in this build. Your local records are unchanged.");
      return;
    }
    const confirmed = await confirmAction({
      title: "Merge from cloud?",
      message:
        "FinanceOS will reconcile cloud records with records on this device. Matching records may be updated with cloud values; unmatched local records are kept. Unsynced local-only transactions may be sent to the signed-in cloud account. No records are deleted.",
      confirmLabel: "Merge records",
    });
    if (!confirmed) return;
    setRestoringCloud(true);
    try {
      const cloud = await pullAll();
      if (!cloud) {
        showAlert("Cloud restore unavailable", "Sign in to the configured cloud account first. No local records were changed.");
        return;
      }
      const saved = await syncFromCloud(cloud);
      if (!saved) {
        showAlert("Cloud records not saved", "The cloud data was retrieved, but FinanceOS couldn't confirm that the local merge was saved. Your existing data was not deleted; retry when storage is available.");
        return;
      }
      showAlert(
        "Cloud records merged",
        `Added missing records from the signed-in account. Cloud data included ${cloud.accounts?.length || 0} accounts and ${cloud.transactions?.length || 0} transactions. Local-only records were kept.`
      );
    } catch {
      showAlert("Cloud restore failed", "Could not retrieve cloud records. Your local records were not changed.");
    } finally {
      setRestoringCloud(false);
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
          <Ionicons name="server-outline" size={20} color={colors.primary} />
        </View>
      </View>

      <Text style={s.title}>Data & Backups</Text>
      <Text style={s.sub}>Export, restore, or import your financial records in one place.</Text>

      {isSupabaseConfigured() ? (
        <Pressable
          style={({ pressed }) => [s.card, pressed && s.cardPressed, restoringCloud && { opacity: 0.72 }]}
          onPress={restoreCloud}
          disabled={restoringCloud}
          accessibilityRole="button"
          accessibilityLabel="Restore missing records from cloud"
          accessibilityState={{ busy: restoringCloud, disabled: restoringCloud }}
        >
          <View style={s.icon}>
            {restoringCloud ? <ActivityIndicator size="small" color={colors.primary} /> : <Ionicons name="cloud-download-outline" size={22} color={colors.primary} />}
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.name}>{restoringCloud ? "Restoring cloud records…" : "Merge cloud records"}</Text>
            <Text style={s.meta}>Reconcile with your signed-in account; no records are deleted</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.secondary} />
        </Pressable>
      ) : (
        <View style={s.note}>
          <Ionicons name="cloud-offline-outline" size={18} color={colors.secondary} />
          <Text style={s.noteText}>Cloud restore is unavailable until Supabase is configured. Your local data tools are ready below.</Text>
        </View>
      )}

      {[
        [
          "download-outline",
          "Export JSON Backup",
          "Full structured FinanceOS backup",
          exportJSONFile,
        ],
        [
          "grid-outline",
          "Export Transactions CSV",
          "Spreadsheet-compatible transaction history",
          exportCSVFile,
        ],
        [
          "cloud-upload-outline",
          "Import JSON / CSV",
          "Restore a backup or ingest bank transaction sheets",
          importFile,
        ],
      ].map(([i, a, b, fn]: any) => (
        <Pressable
          style={({ pressed }) => [s.card, pressed && s.cardPressed]}
          key={a}
          onPress={fn}
          accessibilityRole="button"
          accessibilityLabel={`${a}: ${b}`}
          accessibilityHint={`Opens ${a} on this device`}
        >
          <View style={s.icon}>
            <Ionicons name={i} size={22} color={colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.name}>{a}</Text>
            <Text style={s.meta}>{b}</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.secondary} />
        </Pressable>
      ))}

      <View style={s.note}>
        <Ionicons name="shield-checkmark-outline" size={18} color={colors.green} />
        <Text style={s.noteText}>
          Your financial exports are generated locally on-device. Store backups securely in your trusted personal drive.
        </Text>
      </View>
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
  title: {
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
  cardPressed: {
    opacity: 0.8,
    backgroundColor: colors.cardElevated,
  },
  icon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: colors.lightBlue,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 14,
  },
  name: {
    fontSize: 15,
    fontWeight: "800",
    color: colors.text,
  },
  meta: {
    fontSize: 11,
    color: colors.secondary,
    marginTop: 3,
  },
  note: {
    marginTop: 14,
    padding: 16,
    borderRadius: 16,
    backgroundColor: "rgba(16, 185, 129, 0.08)",
    borderWidth: 1,
    borderColor: "rgba(16, 185, 129, 0.2)",
    flexDirection: "row",
    gap: 10,
  },
  noteText: {
    flex: 1,
    fontSize: 11,
    lineHeight: 16,
    color: colors.green,
    fontWeight: "600",
  },
});
