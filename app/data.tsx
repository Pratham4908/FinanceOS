import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Modal,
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
import { useFinanceStore, waitForPendingBackupSync } from "@/lib/store";
import { pickTextFile, shareTextFile } from "@/lib/fileTransfer";
import { csvToTransactions, validateBackup } from "@/lib/io";
import {
  diffStatementAgainstLedger,
  importMissingStatementRows,
  parseBankStatementCsv,
  ParsedStatementRow,
} from "@/lib/statementImporter";
import { pullAll } from "@/lib/cloud";
import { deleteAllFinancialData } from "@/lib/pinLock";
import { isSupabaseConfigured } from "@/lib/supabase";
import { showAlert, confirmAction } from "@/lib/dialog";
import { DeadLetterSyncOperation, loadDeadLetterSyncQueue, resolveDeadLetterSync } from "@/lib/syncQueue";
import { normalizeSyncEntity } from "@/lib/syncEngine";

export default function Data() {
  const { colors, isLight } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors, isLight]);
  const insets = useSafeAreaInsets();
  const { accounts, transactions, exportJSON, exportCSV, importTransactions, importBackup, syncFromCloud } = useFinanceStore();
  const [restoringCloud, setRestoringCloud] = useState(false);
  const [deletingAllData, setDeletingAllData] = useState(false);
  const deletingAllDataRef = useRef(false);
  const [pendingStatementRows, setPendingStatementRows] = useState<ParsedStatementRow[] | null>(null);
  const [deadLetters, setDeadLetters] = useState<DeadLetterSyncOperation[]>([]);
  useEffect(() => { void loadDeadLetterSyncQueue().then(setDeadLetters); }, []);
  const resolveQueuedItem = async (id: string, retry: boolean) => {
    if (!retry && !(await confirmAction({
      title: "Discard pending change?",
      message: "This change will no longer be sent to the cloud. Export a backup first if you need it.",
      confirmLabel: "Discard", destructive: true,
    }))) return;
    try {
      if (!(await resolveDeadLetterSync(id, retry))) {
        showAlert("Change not moved", "A newer change may already be queued.");
      }
      setDeadLetters(await loadDeadLetterSyncQueue());
    } catch {
      showAlert("Update failed", "The pending change could not be updated.");
    }
  };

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
      const confirmed = await confirmAction({
        title: "Replace local financial data?",
        message: "This backup will replace the financial records on this device. When cloud sync is configured, matching cloud records may be updated and cloud-only records will be kept. Export your current data first if you need a copy.",
        confirmLabel: "Restore backup",
        destructive: true,
      });
      if (!confirmed) return;
      let ok = false;
      try {
        ok = await importBackup(data);
      } catch {
        showAlert("Import Failed", "The backup could not be saved. Your previous local records were retained.");
        return;
      }
      if (!ok) {
        showAlert("Import Paused", "Resolve pending sync changes before replacing the local ledger.");
        return;
      }
      if (isSupabaseConfigured()) {
        const cloudOk = await waitForPendingBackupSync();
        if (cloudOk) {
          showAlert("Import Complete", "Your backup was restored locally and synced to cloud.");
        } else {
          showAlert("Restored Locally", "Your backup was restored on this device. Cloud upload will retry on next sync.");
        }
        return;
      }
      showAlert("Import Complete", "Your backup was restored locally.");
      return;
    }
    const rows = csvToTransactions(text);
    if (rows.length > 0) {
        let n: number;
        try {
          n = importTransactions(rows);
        } catch (error) {
          showAlert("CSV Import Paused", error instanceof Error ? error.message : "The CSV could not be imported.");
          return;
        }
      showAlert(
        "CSV Import",
        `${n} new transactions imported. Check account IDs and duplicates if none were added.`
      );
      return;
    }

    const rejected: string[] = [];
    const statementRows = parseBankStatementCsv(text, (row, reason) => rejected.push(`Row ${row}: ${reason}`));
    if (rejected.length) {
      const proceed = await confirmAction({
        title: "Statement rows need review",
        message: `${rejected.length} row(s) could not be read. ${rejected.slice(0, 3).join("; ")}. Continue with the ${statementRows.length} readable rows?`,
        confirmLabel: "Continue",
      });
      if (!proceed) return;
    }
    if (statementRows.length > 0) {
      if (accounts.length === 0) {
        showAlert("Account Required", "Add a bank or card account in Accounts before importing a bank statement.");
        return;
      }
      if (accounts.length === 1) {
        await runStatementDiffImport(statementRows, accounts[0].id, accounts[0].name);
        return;
      }
      setPendingStatementRows(statementRows);
      return;
    }

    showAlert(
      "Unrecognized File Format",
      "Could not detect a FinanceOS JSON backup, FinanceOS CSV, or a supported bank statement CSV (with Date, Narration, and Debit/Credit columns)."
    );
  };

  const runStatementDiffImport = async (
    statementRows: ParsedStatementRow[],
    accountId: string,
    accountName: string
  ) => {
    const diff = diffStatementAgainstLedger(statementRows, transactions, accountId);
    if (diff.missingRows.length === 0) {
      showAlert(
        "Statement Matched Ledger",
        `All ${diff.totalRows} rows for ${accountName} are already saved (${diff.matchedExistingCount} matched). No duplicates were added.`
      );
      return;
    }
    const confirmed = await confirmAction({
      title: `Import ${diff.missingRows.length} Missing Statement Row${diff.missingRows.length === 1 ? "" : "s"}?`,
      message: `Account: ${accountName}\nParsed entries: ${diff.totalRows}\nAlready matched in ledger: ${diff.matchedExistingCount}\nNew missed entries: ${diff.missingRows.length}`,
      confirmLabel: `Import ${diff.missingRows.length}`,
    });
    if (!confirmed) return;
      let res: ReturnType<typeof importMissingStatementRows>;
      try {
        res = importMissingStatementRows(diff, accountId);
      } catch (error) {
        showAlert("Statement Import Paused", error instanceof Error ? error.message : "The statement could not be imported.");
        return;
      }
    showAlert(
      "Bank Statement Imported",
      `Imported ${res.importedCount} missing transaction(s) into ${accountName}; skipped ${res.skippedDuplicates} existing/duplicate row(s).`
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

      {deadLetters.map(item => (
        <View key={item.id} style={s.note}>
          <View style={{ flex: 1 }}>
            <Text style={s.noteText}>Pending {item.entity} change · {item.reason}</Text>
            {normalizeSyncEntity(item.entity) ? (
              <Pressable onPress={() => void resolveQueuedItem(item.id, true)}>
                <Text style={s.name}>Retry change</Text>
              </Pressable>
            ) : null}
            <Pressable onPress={() => void resolveQueuedItem(item.id, false)}>
              <Text style={s.name}>Discard pending change</Text>
            </Pressable>
          </View>
        </View>
      ))}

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
          "Import JSON / CSV / Bank Statement",
          "Restore backups or diff-import Indian bank CSVs (skips saved SMS)",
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

      <Pressable
        style={({ pressed }) => [
          s.card,
          { marginTop: 12, borderColor: "rgba(244, 63, 94, 0.35)" },
          pressed && s.cardPressed,
          deletingAllData && { opacity: 0.65 },
        ]}
        disabled={deletingAllData}
        onPress={async () => {
          if (deletingAllDataRef.current) return;
          deletingAllDataRef.current = true;
          try {
            const confirmed = await confirmAction({
              title: "Delete All Financial Data?",
              message:
                "This permanently erases all accounts, transactions, budgets, goals, FDs, investments, and cloud financial records (if signed in). Your login account stays intact. Export a backup first if needed.",
              confirmLabel: "Delete All Data",
              destructive: true,
            });
            if (!confirmed) return;
            setDeletingAllData(true);
            const res = await deleteAllFinancialData();
            showAlert("All Data Deleted", res.message);
          } catch (e: any) {
            showAlert("Delete Failed", e?.message || "Could not delete all financial data.");
          } finally {
            deletingAllDataRef.current = false;
            setDeletingAllData(false);
          }
        }}
        accessibilityRole="button"
        accessibilityLabel="Delete all financial data"
      >
        <View style={[s.icon, { backgroundColor: "rgba(244, 63, 94, 0.14)" }]}>
          {deletingAllData ? (
            <ActivityIndicator size="small" color={colors.rose} />
          ) : (
            <Ionicons name="trash-outline" size={22} color={colors.rose} />
          )}
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[s.name, { color: colors.rose }]}>
            {deletingAllData ? "Deleting All Data…" : "Delete All Data"}
          </Text>
          <Text style={s.meta}>Erase all financial records & start fresh without deleting your login</Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.rose} />
      </Pressable>

      <Modal
        visible={Boolean(pendingStatementRows)}
        transparent
        animationType="fade"
        onRequestClose={() => setPendingStatementRows(null)}
      >
        <View style={s.modalBackdrop}>
          <View style={s.modalCard}>
            <Text style={s.modalTitle}>Select Statement Account</Text>
            <Text style={s.modalSub}>
              Found {pendingStatementRows?.length ?? 0} statement entries. Choose which account this statement belongs to so FinanceOS only imports missing transactions.
            </Text>
            <ScrollView style={{ maxHeight: 260, marginTop: 12 }}>
              {accounts.map((acc) => (
                <Pressable
                  key={acc.id}
                  style={s.accountChoiceBtn}
                  onPress={() => {
                    const rowsToImport = pendingStatementRows || [];
                    setPendingStatementRows(null);
                    void runStatementDiffImport(rowsToImport, acc.id, acc.name);
                  }}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={s.accountChoiceName}>{acc.name}</Text>
                    <Text style={s.accountChoiceMeta}>
                      {acc.institution} · {acc.type.replace("_", " ")}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={colors.secondary} />
                </Pressable>
              ))}
            </ScrollView>
            <Pressable style={s.modalCancelBtn} onPress={() => setPendingStatementRows(null)}>
              <Text style={s.modalCancelText}>Cancel</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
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
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.72)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalCard: {
    width: "100%",
    maxWidth: 420,
    backgroundColor: colors.card,
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.border,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "900",
    color: colors.text,
  },
  modalSub: {
    fontSize: 12.5,
    lineHeight: 18,
    color: colors.secondary,
    marginTop: 6,
  },
  accountChoiceBtn: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.backgroundElevated,
    marginBottom: 8,
  },
  accountChoiceName: {
    fontSize: 14,
    fontWeight: "800",
    color: colors.text,
  },
  accountChoiceMeta: {
    fontSize: 11.5,
    color: colors.secondary,
    marginTop: 2,
  },
  modalCancelBtn: {
    marginTop: 10,
    alignItems: "center",
    paddingVertical: 10,
  },
  modalCancelText: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.secondary,
  },
});
