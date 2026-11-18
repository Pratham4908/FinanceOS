import { useState } from "react";
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors } from "@/constants/theme";
import { useFinanceStore } from "@/lib/store";
import { pickTextFile, shareTextFile } from "@/lib/fileTransfer";
import { csvToTransactions, validateBackup } from "@/lib/io";
import { pullAll } from "@/lib/cloud";
import { syncNow } from "@/lib/sync";

export default function BackupScreen() {
  const insets = useSafeAreaInsets();
  const {
    exportJSON,
    exportCSV,
    importTransactions,
    importBackup,
    accounts,
    transactions,
    assets,
    liabilities,
    syncFromCloud,
  } = useFinanceStore();

  const [syncing, setSyncing] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [lastCloudSync, setLastCloudSync] = useState<string | null>(null);

  const handleExportJSON = async () => {
    try {
      const payload = exportJSON();
      const filename = `finance-os-backup-${new Date().toISOString().split("T")[0]}.json`;
      const ok = await shareTextFile(filename, payload, "application/json");
      if (!ok) {
        Alert.alert(
          "Export Ready",
          "File sharing is not available on this environment, but backup payload was verified."
        );
      }
    } catch (err: any) {
      Alert.alert("Export Error", err?.message || "Failed to generate backup.");
    }
  };

  const handleExportCSV = async () => {
    try {
      const payload = exportCSV();
      const filename = `finance-os-transactions-${new Date().toISOString().split("T")[0]}.csv`;
      const ok = await shareTextFile(filename, payload, "text/csv");
      if (!ok) {
        Alert.alert(
          "Export Ready",
          "File sharing is not available on this environment, but CSV data was generated."
        );
      }
    } catch (err: any) {
      Alert.alert("Export Error", err?.message || "Failed to export CSV.");
    }
  };

  const handleImportFile = async () => {
    try {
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
          Alert.alert("Import Error", "The JSON file is not a valid Finance OS backup.");
          return;
        }
        const ok = importBackup(data);
        Alert.alert(
          ok ? "Restore Successful" : "Restore Failed",
          ok
            ? "Accounts, transactions, assets, and liabilities were restored locally."
            : "The backup data structure could not be applied."
        );
        return;
      }

      const rows = csvToTransactions(text);
      if (rows.length > 0) {
        const count = importTransactions(rows);
        Alert.alert(
          "CSV Import Complete",
          count > 0
            ? `Imported ${count} transactions.`
            : "No new transactions were imported. Check for duplicates and include a matching accountId when your ledger has multiple accounts."
        );
      } else {
        Alert.alert("Import Error", "File did not contain valid Finance OS backup data or CSV rows.");
      }
    } catch (err: any) {
      Alert.alert("Import Failed", err?.message || "Could not read file.");
    }
  };

  const handleCloudBackup = async () => {
    setSyncing(true);
    try {
      const res = await syncNow();
      if (res.ok) {
        setLastCloudSync(new Date().toLocaleTimeString());
        Alert.alert("Cloud Backup Complete", res.message);
      } else {
        Alert.alert("Cloud Backup Notice", res.message);
      }
    } catch (err: any) {
      Alert.alert("Cloud Backup Failed", err?.message || "Check your internet connection or cloud settings.");
    } finally {
      setSyncing(false);
    }
  };

  const handleCloudRestore = async () => {
    Alert.alert(
      "Restore from Cloud",
      "This will pull the latest cloud state and merge any missing records into your local vault.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Restore",
          style: "default",
          onPress: async () => {
            setRestoring(true);
            try {
              const cloud = await pullAll();
              if (!cloud) {
                Alert.alert("Cloud Restore", "No cloud records found or user not signed in.");
                return;
              }
              syncFromCloud(cloud);
              Alert.alert(
                "Cloud Restore Complete",
                `Retrieved ${cloud.accounts?.length || 0} accounts, ${cloud.transactions?.length || 0} transactions, and ${cloud.holdings?.length || 0} investments.`
              );
            } catch (err: any) {
              Alert.alert("Cloud Restore Failed", err?.message || "Failed to retrieve cloud records.");
            } finally {
              setRestoring(false);
            }
          },
        },
      ]
    );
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
      {/* Top Header */}
      <View style={s.header}>
        <Pressable
          hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
          style={({ pressed }) => [s.backBtn, pressed && s.pressed]}
          onPress={() => {
            if (router.canGoBack()) {
              router.back();
            } else {
              router.replace("/(tabs)/home");
            }
          }}
        >
          <Ionicons name="arrow-back" size={20} color={colors.text} />
        </Pressable>
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={s.title}>Backup & Restore</Text>
      <Text style={s.sub}>Cloud synchronization and local record portability</Text>
        </View>
      </View>

      {/* Vault Status Card */}
      <View style={s.statusCard}>
        <View style={s.statusHeader}>
          <View style={s.statusIcon}>
            <Ionicons name="shield-checkmark" size={22} color={colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.statusTitle}>Records on this device</Text>
            <Text style={s.statusMeta}>
              {accounts.length} accounts • {transactions.length} transactions • {assets.length + liabilities.length} items
            </Text>
          </View>
          <View style={s.statusBadge}>
            <View style={s.greenDot} />
            <Text style={s.badgeText}>Active</Text>
          </View>
        </View>

        {lastCloudSync && (
          <View style={s.syncStamp}>
            <Ionicons name="cloud-done-outline" size={14} color={colors.secondary} />
            <Text style={s.syncStampText}>Last synced: {lastCloudSync}</Text>
          </View>
        )}
      </View>

      {/* Cloud Sync Actions */}
      <Text style={s.sectionHeader}>CLOUD SYNCHRONIZATION</Text>

      <Pressable
        style={({ pressed }) => [s.actionCard, pressed && s.cardPressed]}
        onPress={handleCloudBackup}
        disabled={syncing}
      >
        <View style={[s.cardIcon, { backgroundColor: colors.surfaceBlue }]}>
          {syncing ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : (
            <Ionicons name="cloud-upload" size={20} color={colors.primary} />
          )}
        </View>
        <View style={{ flex: 1 }}>
          <Text style={s.cardTitle}>Backup to Cloud</Text>
          <Text style={s.cardDesc}>Sync local records to your signed-in cloud account</Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.muted} />
      </Pressable>

      <Pressable
        style={({ pressed }) => [s.actionCard, pressed && s.cardPressed]}
        onPress={handleCloudRestore}
        disabled={restoring}
      >
        <View style={[s.cardIcon, { backgroundColor: colors.surfaceBlue }]}>
          {restoring ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : (
            <Ionicons name="cloud-download" size={20} color={colors.primary} />
          )}
        </View>
        <View style={{ flex: 1 }}>
          <Text style={s.cardTitle}>Restore from Cloud</Text>
          <Text style={s.cardDesc}>Download and merge your cloud backups onto this device</Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.muted} />
      </Pressable>

      {/* Offline Vault Actions */}
      <Text style={s.sectionHeader}>LOCAL DATA PORTABILITY</Text>

      <Pressable
        style={({ pressed }) => [s.actionCard, pressed && s.cardPressed]}
        onPress={handleExportJSON}
      >
        <View style={[s.cardIcon, { backgroundColor: colors.surfaceBlue }]}>
          <Ionicons name="download-outline" size={20} color={colors.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={s.cardTitle}>Export JSON Backup</Text>
          <Text style={s.cardDesc}>Complete structured backup of all accounts, transactions, and rules</Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.muted} />
      </Pressable>

      <Pressable
        style={({ pressed }) => [s.actionCard, pressed && s.cardPressed]}
        onPress={handleExportCSV}
      >
        <View style={[s.cardIcon, { backgroundColor: colors.surfaceBlue }]}>
          <Ionicons name="grid-outline" size={20} color={colors.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={s.cardTitle}>Export Transactions CSV</Text>
          <Text style={s.cardDesc}>Export spreadsheet-ready format compatible with Excel and Sheets</Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.muted} />
      </Pressable>

      <Pressable
        style={({ pressed }) => [s.actionCard, pressed && s.cardPressed]}
        onPress={handleImportFile}
      >
        <View style={[s.cardIcon, { backgroundColor: colors.lightRed }]}>
          <Ionicons name="folder-open-outline" size={20} color={colors.red} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={s.cardTitle}>Restore from File</Text>
          <Text style={s.cardDesc}>Restore from a local .json vault snapshot or import .csv statements</Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.muted} />
      </Pressable>

      {/* Security Note */}
      <View style={s.securityNotice}>
        <Ionicons name="lock-closed" size={16} color={colors.primary} />
        <Text style={s.securityNoticeText}>
          Finance OS backups are user-isolated and client-side controlled. Exports contain raw financial data—store them securely.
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
    padding: 20,
    maxWidth: 800,
    width: "100%",
    alignSelf: "center",
  },
  header: {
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
  pressed: {
    opacity: 0.75,
    transform: [{ scale: 0.98 }],
  },
  title: {
    fontSize: 22,
    fontWeight: "900",
    color: colors.text,
    letterSpacing: -0.3,
  },
  sub: {
    fontSize: 12,
    color: colors.secondary,
    marginTop: 2,
  },
  statusCard: {
    backgroundColor: colors.card,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 24,
  },
  statusHeader: {
    flexDirection: "row",
    alignItems: "center",
  },
  statusIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: colors.surfaceBlue,
    borderWidth: 1,
    borderColor: "rgba(26, 86, 219, 0.15)",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  statusTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: colors.text,
  },
  statusMeta: {
    fontSize: 12,
    color: colors.secondary,
    marginTop: 2,
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#DCFCE7",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
    gap: 5,
  },
  greenDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#16A34A",
  },
  badgeText: {
    fontSize: 10,
    fontWeight: "800",
    color: "#16A34A",
  },
  syncStamp: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: 6,
  },
  syncStampText: {
    fontSize: 11,
    color: colors.secondary,
  },
  sectionHeader: {
    fontSize: 11,
    fontWeight: "800",
    color: colors.muted,
    letterSpacing: 0.8,
    marginBottom: 10,
    marginTop: 4,
  },
  actionCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 15,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 10,
  },
  cardPressed: {
    backgroundColor: colors.surfaceBlue,
    transform: [{ scale: 0.99 }],
  },
  cardIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 14,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: colors.text,
  },
  cardDesc: {
    fontSize: 11,
    color: colors.secondary,
    marginTop: 2,
  },
  securityNotice: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surfaceBlue,
    borderWidth: 1,
    borderColor: "rgba(26, 86, 219, 0.15)",
    padding: 14,
    borderRadius: 16,
    marginTop: 14,
    gap: 10,
  },
  securityNoticeText: {
    flex: 1,
    fontSize: 11,
    color: colors.primary,
    lineHeight: 16,
  },
});
