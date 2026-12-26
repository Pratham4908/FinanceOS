import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  PermissionsAndroid,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { showAlert, confirmAction } from "@/lib/dialog";
import * as Clipboard from "expo-clipboard";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme, ThemeColors } from "@/constants/theme";
import { formatCurrency, formatINR } from "@/lib/finance";
import { useFinanceStore } from "@/lib/store";
import { pickTextFile } from "@/lib/fileTransfer";
import {
  BalanceDriftAlert,
  getBalanceDriftAlerts,
  resolveBalanceDriftAlert,
} from "@/lib/balanceDrift";
import {
  diffStatementAgainstLedger,
  importMissingStatementRows,
  parseStatementTextOrCsv,
} from "@/lib/statementImporter";
import {
  composeNotificationText,
  stripInvisibleNotificationText,
  parseFinancialSMS,
  parseMultipleSMS,
  checkClipboardForFinancialSMS,
  resetClipboardCache,
  importBatchSMSAlerts,
  importParsedSMSAlert,
  resolveSmsImportAccount,
  inspectSmsMessage,
  SAMPLE_INDIAN_SMS_PRESETS,
  ParsedSMSAlert,
} from "@/lib/smsTracker";
import {
  getSmsAutoImportPreferences,
  subscribeToSmsAutoImportPreferences,
  updateSmsAutoImportPreferences,
  processCapturedFinanceMessages,
  runManualSmsResync,
} from "@/lib/smsAutoSync";
import {
  addBlockedSmsSender,
  addTrustedSmsSender,
  clearSmsSyncDiagnostics,
  getSmsSenderRules,
  getSmsSyncDiagnosticsSnapshot,
  removeBlockedSmsSender,
  removeTrustedSmsSender,
  saveSmsSenderRules,
  SmsSenderRules,
  SmsSyncDiagnosticsSnapshot,
} from "@/lib/smsSenderRules";
import { safeGoBack } from "@/lib/navigationBack";
import {
  CapturedFinanceNotification,
  getCapturedFinanceNotifications,
  hasNotificationCaptureAccess,
  isNotificationCaptureAvailable,
  removeCapturedFinanceNotifications,
} from "@/lib/financeNotificationCapture";

export default function SMSTrackerScreen() {
  const { colors, isLight } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors, isLight]);
  const insets = useSafeAreaInsets();
  const { accounts, transactions, hideBalances } = useFinanceStore();

  const [inputText, setInputText] = useState("");
  const [parsedList, setParsedList] = useState<ParsedSMSAlert[]>([]);
  const [importedIds, setImportedIds] = useState<Set<string>>(new Set());
  const [clipboardAlert, setClipboardAlert] = useState<ParsedSMSAlert | null>(null);
  const [importing, setImporting] = useState(false);
  const [notificationAccess, setNotificationAccess] = useState(false);
  const [smsReceiveAccess, setSmsReceiveAccess] = useState(false);
  const [capturedNotifications, setCapturedNotifications] = useState<CapturedFinanceNotification[]>([]);
  const [pendingNotification, setPendingNotification] = useState<CapturedFinanceNotification | null>(null);
  const [loadingNotifications, setLoadingNotifications] = useState(false);
  const [notificationError, setNotificationError] = useState(false);
  const [autoImportEnabled, setAutoImportEnabled] = useState(false);
  const [autoImportUpdating, setAutoImportUpdating] = useState(false);
  const notificationRefreshInFlight = useRef(false);
  const [targetAccountId, setTargetAccountId] = useState<string | undefined>();
  const [activeTab, setActiveTab] = useState<"review" | "rules" | "diagnostics">("review");
  const [senderRules, setSenderRules] = useState<SmsSenderRules>({
    trustedSenders: [],
    blockedSenders: [],
    requireVerifiedSenderForAutoSync: true,
    allowEmailAlertNotifications: false,
    updatedAt: "",
  });
  const [newTrustedSender, setNewTrustedSender] = useState("");
  const [newBlockedSender, setNewBlockedSender] = useState("");
  const [balanceDriftAlerts, setBalanceDriftAlerts] = useState<BalanceDriftAlert[]>([]);
  const [statementImporting, setStatementImporting] = useState(false);
  const [diagnostics, setDiagnostics] = useState<SmsSyncDiagnosticsSnapshot>({
    lastAttemptAt: null,
    lastSuccessfulSyncAt: null,
    logs: [],
    failedMessages: [],
  });
  const [resyncing, setResyncing] = useState(false);

  const parsedCapturedItems = useMemo(
    () =>
      capturedNotifications.map((notification) => ({
        notification,
        parsed: parseFinancialSMS(notification.text, notification.title, {
          id: notification.id,
          postedAt: notification.postedAt,
          packageName: notification.packageName,
        }),
      })),
    [capturedNotifications, accounts, transactions]
  );
  const hasDuplicateCaptured = useMemo(
    () => parsedCapturedItems.some((item) => item.parsed?.isDuplicate),
    [parsedCapturedItems]
  );
  const hasUnconfirmedCaptured = useMemo(
    () => parsedCapturedItems.some((item) => !item.parsed),
    [parsedCapturedItems]
  );

  const loadRulesAndDiagnostics = useCallback(async () => {
    const [rules, diag, drifts] = await Promise.all([
      getSmsSenderRules(),
      getSmsSyncDiagnosticsSnapshot(),
      getBalanceDriftAlerts(),
    ]);
    setSenderRules(rules);
    setDiagnostics(diag);
    setBalanceDriftAlerts(drifts);
  }, []);

  useEffect(() => {
    void loadRulesAndDiagnostics();
  }, [loadRulesAndDiagnostics]);

  useEffect(() => {
    let active = true;
    void getSmsAutoImportPreferences().then((preferences) => {
      if (active) setAutoImportEnabled(preferences.enabled);
    });
    const unsubscribe = subscribeToSmsAutoImportPreferences((preferences) => {
      if (active) setAutoImportEnabled(preferences.enabled);
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const toggleAutomaticImport = async (enabled: boolean) => {
    if (autoImportUpdating) return;
    setAutoImportUpdating(true);
    try {
      const saved = await updateSmsAutoImportPreferences({ enabled });
      setAutoImportEnabled(saved.enabled);
    } catch {
      showAlert("Setting not saved", "Automatic import could not be changed. Please try again.");
    } finally {
      setAutoImportUpdating(false);
    }
  };

  useEffect(() => {
    if (targetAccountId && !accounts.some((account) => account.id === targetAccountId)) setTargetAccountId(undefined);
  }, [accounts, targetAccountId]);

  useEffect(() => {
    void getSmsAutoImportPreferences().then((preferences) => {
      if (preferences.defaultAccountId && accounts.some((account) => account.id === preferences.defaultAccountId)) {
        setTargetAccountId(preferences.defaultAccountId);
      }
    });
  }, [accounts]);

  const refreshNotifications = useCallback(async (): Promise<boolean> => {
    if (!isNotificationCaptureAvailable()) return false;
    if (notificationRefreshInFlight.current) return false;
    notificationRefreshInFlight.current = true;
    setLoadingNotifications(true);
    try {
      const hasAccess = await hasNotificationCaptureAccess();
      setNotificationAccess(hasAccess);
      const hasSmsAccess = Platform.OS === "android"
        ? await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.RECEIVE_SMS)
        : false;
      setSmsReceiveAccess(hasSmsAccess);
      setCapturedNotifications(await getCapturedFinanceNotifications());
      setNotificationError(false);
      return true;
    } catch {
      // Keep the last known access state and queue visible when storage is temporarily unavailable.
      setNotificationError(true);
      return false;
    } finally {
      notificationRefreshInFlight.current = false;
      setLoadingNotifications(false);
    }
  }, []);

  const handleSyncNotifications = async () => {
    if (loadingNotifications) return;
    const refreshed = await refreshNotifications();
    if (!refreshed) {
      showAlert("Sync unavailable", "Finance messages could not be refreshed. Existing saved alerts have been kept; check Android access and try again.");
      return;
    }

    let imported = 0;
    if (autoImportEnabled) {
      try {
        imported = await processCapturedFinanceMessages();
        const refreshedAfterImport = await refreshNotifications();
        if (!refreshedAfterImport) {
          showAlert("Sync partly complete", `${imported} completed transaction${imported === 1 ? " was" : "s were"} added. Some captured alerts are still available for review.`);
          return;
        }
      } catch {
        setNotificationError(true);
        showAlert("Sync needs review", "The captured messages are still saved. FinanceOS could not finish automatic import, so please review them here.");
        return;
      }
      showAlert("Sync complete", imported > 0
        ? `${imported} completed transaction${imported === 1 ? " was" : "s were"} added. Unclear or unmatched messages remain for review.`
        : "Captured messages were checked. Unclear or unmatched messages remain for review.");
      return;
    }

    showAlert("Messages refreshed", "Newly captured finance alerts are ready for review. Automatic import is off.");
  };

  useEffect(() => {
    void refreshNotifications();
    const interval = setInterval(() => void refreshNotifications(), 12_000);
    return () => clearInterval(interval);
  }, [refreshNotifications]);

  const handleCheckClipboard = async () => {
    setPendingNotification(null);
    resetClipboardCache();
    const alert = await checkClipboardForFinancialSMS();
    if (alert) {
      setClipboardAlert(alert);
    } else {
      showAlert(
        "Clipboard Checked",
        "No transaction SMS or UPI alert detected on your clipboard. Copy a bank/UPI message or use a sample bank preset below."
      );
    }
  };

  const handleClearAlreadyRecordedQueue = async () => {
    const duplicateIds = parsedCapturedItems
      .filter((item) => item.parsed?.isDuplicate)
      .map((item) => item.notification.id);
    if (duplicateIds.length === 0) return;
    try {
      await removeCapturedFinanceNotifications(duplicateIds);
      setCapturedNotifications((items) => items.filter((item) => !duplicateIds.includes(item.id)));
      showAlert("Queue Cleaned", `Removed ${duplicateIds.length} already-recorded alert${duplicateIds.length === 1 ? "" : "s"}.`);
    } catch {
      showAlert("Cleanup Failed", "Could not remove recorded alerts right now. Please try again.");
    }
  };

  const handleDismissUnconfirmedQueue = async () => {
    const unconfirmedIds = parsedCapturedItems
      .filter((item) => !item.parsed)
      .map((item) => item.notification.id);
    if (unconfirmedIds.length === 0) return;
    try {
      await removeCapturedFinanceNotifications(unconfirmedIds);
      setCapturedNotifications((items) => items.filter((item) => !unconfirmedIds.includes(item.id)));
      if (pendingNotification && unconfirmedIds.includes(pendingNotification.id)) {
        setPendingNotification(null);
      }
      showAlert(
        "Non-Transaction Alerts Removed",
        `Dismissed ${unconfirmedIds.length} promotional or unconfirmed alert${unconfirmedIds.length === 1 ? "" : "s"}.`
      );
    } catch {
      showAlert("Cleanup Failed", "Could not clear non-transaction alerts right now. Please try again.");
    }
  };

  const handleParseInput = () => {
    if (!inputText.trim()) {
      showAlert("Empty Text", "Please paste one or more transactional SMS messages.");
      return;
    }
    if (pendingNotification) {
      const parsed = parseFinancialSMS(inputText, pendingNotification.title, {
        id: pendingNotification.id,
        postedAt: pendingNotification.postedAt,
        packageName: pendingNotification.packageName,
      });
      if (parsed) {
        setParsedList([parsed]);
        return;
      }
    }

    const results = parseMultipleSMS(inputText);
    if (results.length === 0) {
      const inspection = inspectSmsMessage(inputText, "BANK_ALERT", undefined, { sourceType: "manual_paste" });
      if (inspection.parsed) {
        setParsedList([inspection.parsed]);
      } else {
        showAlert(
          `Ignored (${inspection.messageClass.toUpperCase()})`,
          inspection.reason || "Could not detect a completed financial transaction."
        );
      }
    } else {
      setParsedList(results);
    }
  };

  const handleImportItem = async (alert: ParsedSMSAlert) => {
    if (importing || importedIds.has(alert.id)) return;
    setImporting(true);
    try {
      const res = await importParsedSMSAlert(
        alert,
        targetAccountId
      );
      let queueCleanupFailed = false;
      if (alert.captureId) {
        try {
          await removeCapturedFinanceNotifications([alert.captureId]);
          setCapturedNotifications((items) => items.filter((item) => item.id !== alert.captureId));
          setPendingNotification(null);
        } catch {
          queueCleanupFailed = true;
        }
      }
      if (res.isDuplicate) {
        setImportedIds((prev) => new Set(prev).add(alert.id));
        showAlert("Already Recorded", `This transaction${alert.referenceNo ? ` (${alert.referenceNo})` : ""} is already saved in your ledger.${queueCleanupFailed ? " The captured alert remains in the review queue." : ""}`);
      } else {
        setImportedIds((prev) => new Set(prev).add(alert.id));
        if (res.driftAlert) {
          setBalanceDriftAlerts(await getBalanceDriftAlerts());
        }
        const driftNote = res.driftAlert
          ? `\n\nBalance gap detected on ${res.driftAlert.accountName}: ₹${res.driftAlert.gapAmount.toLocaleString("en-IN")} (${res.driftAlert.direction === "missing_expense" ? "possible missed spend SMS" : "possible missed credit SMS"}). Review above.`
          : "";
        showAlert("Added to Ledger", `Saved ${alert.merchant} for ${formatINR(alert.amount)} in this app.${queueCleanupFailed ? " The captured alert remains in the review queue." : ""}${driftNote}`);
      }
    } catch (e: any) {
      showAlert("Import Error", e?.message || "Could not save transaction");
    } finally {
      setImporting(false);
    }
  };

  const handleImportAll = async () => {
    if (importing) return;
    const pending = parsedList.filter((item) => !importedIds.has(item.id));
    if (!pending.length) return;

    setImporting(true);
    try {
      const result = await importBatchSMSAlerts(
        pending,
        targetAccountId
      );
      const failedIds = new Set(result.failedIds);
      const failedItems = pending.filter((item) => failedIds.has(item.id));
      const processedItems = pending.filter((item) => !failedIds.has(item.id));
      const capturedIds = processedItems.flatMap((item) => item.captureId ? [item.captureId] : []);
      let queueCleanupFailed = false;
      if (capturedIds.length) {
        try {
          await removeCapturedFinanceNotifications(capturedIds);
          setCapturedNotifications((items) => items.filter((item) => !capturedIds.includes(item.id)));
        } catch {
          queueCleanupFailed = true;
        }
      }
      setParsedList(failedItems);
      if (failedItems.length === 0) {
        setInputText("");
        setPendingNotification(null);
      }
      showAlert(
        "Batch Complete",
        `Imported ${result.importedCount}; skipped ${result.duplicateCount} duplicate(s); could not save ${result.failedCount}.${queueCleanupFailed ? " Some saved alerts remain in the review queue." : ""}`
      );
    } catch {
      showAlert("Import Failed", "Some messages could not be saved. Check that you have an account in Finance OS and try again.");
    } finally {
      setImporting(false);
    }
  };

  const reviewCapturedNotification = (notification: CapturedFinanceNotification) => {
    const sourceType = notification.packageName === "android.sms" ? "sms" : "notification";
    setPendingNotification(notification);
    setInputText(composeNotificationText(notification.text, notification.title, sourceType));
    const parsed = parseFinancialSMS(notification.text, notification.title, {
      id: notification.id,
      postedAt: notification.postedAt,
      packageName: notification.packageName,
    });
    setParsedList(parsed ? [parsed] : []);
    if (!parsed) {
      showAlert(
        "Not added to your ledger",
        "FinanceOS could not confirm a completed transaction in this alert, so it was not imported. If it is a real transaction, check the message and account before saving; otherwise dismiss it."
      );
    }
  };

  const dismissCapturedNotification = async (id: string) => {
    try {
      await removeCapturedFinanceNotifications([id]);
      setCapturedNotifications((items) => items.filter((item) => item.id !== id));
      if (pendingNotification?.id === id) setPendingNotification(null);
    } catch {
      showAlert("Alert not removed", "FinanceOS could not update the saved review queue. Try again.");
    }
  };

  const handleResolveDrift = async (
    alert: BalanceDriftAlert,
    action: "record_missing" | "adjust_only" | "dismiss"
  ) => {
    const res = await resolveBalanceDriftAlert(alert.id, action);
    setBalanceDriftAlerts(await getBalanceDriftAlerts());
    if (!res.ok) {
      showAlert("Review required", "The account is unavailable or its balance changed since this alert. Review the current balance and reconcile it against a recent bank statement.");
      return;
    }
    if (res.ok && action === "record_missing") {
      showAlert(
        "Missing Transaction Recorded",
        `Logged ${formatINR(alert.gapAmount)} (${alert.direction === "missing_expense" ? "expense" : "credit"}) on ${alert.accountName} so your balance matches ${formatINR(alert.reportedAvailableBalance)}.`
      );
    } else if (res.ok && action === "adjust_only") {
      showAlert(
        "Account Balance Calibrated",
        `${alert.accountName} balance updated to match bank Avl Bal (${formatINR(alert.reportedAvailableBalance)}).`
      );
    }
  };

  const handleStatementRecoveryImport = async () => {
    if (statementImporting) return;
    if (accounts.length === 0) {
      showAlert("Account Required", "Add your bank or card account first before importing a bank statement.");
      return;
    }
    const chosenAccount =
      (targetAccountId ? accounts.find((acc) => acc.id === targetAccountId) : undefined) ||
      (accounts.length === 1 ? accounts[0] : undefined);
    if (!chosenAccount) {
      showAlert(
        "Select Target Account First",
        "Choose the bank/card account below under 'Fallback Account', then tap Bank Statement CSV Import so we only import missing transactions for that account."
      );
      return;
    }

    setStatementImporting(true);
    try {
      const raw = await pickTextFile();
      if (!raw) return;

      const rejected: string[] = [];
      const parsedRows = parseStatementTextOrCsv(raw, (row, reason) => rejected.push(`Row ${row}: ${reason}`));
      if (rejected.length) {
        const proceed = await confirmAction({
          title: "Statement rows need review",
          message: `${rejected.length} row(s) could not be read. ${rejected.slice(0, 3).join("; ")}. Continue with readable rows?`,
          confirmLabel: "Continue",
        });
        if (!proceed) return;
      }
      if (parsedRows.length === 0) {
        showAlert(
          "No Statement Rows Found",
          "Upload a bank statement CSV/TSV (HDFC, SBI, ICICI, Axis, Kotak, etc.) with Date, Narration, Debit/Credit, or paste bank alert text."
        );
        return;
      }

      const diff = diffStatementAgainstLedger(parsedRows, transactions, chosenAccount.id);
      if (diff.missingRows.length === 0) {
        showAlert(
          "All Caught Up",
          `Checked ${diff.totalRows} statement entries for ${chosenAccount.name} — every transaction is already in your ledger (${diff.matchedExistingCount} matched).`
        );
        return;
      }

      const confirmed = await confirmAction({
        title: `Recover ${diff.missingRows.length} Missed Transaction${diff.missingRows.length === 1 ? "" : "s"}?`,
        message: `Account: ${chosenAccount.name}\nTotal rows in file: ${diff.totalRows}\nAlready saved from SMS/manual: ${diff.matchedExistingCount}\nNew missed-SMS entries to import: ${diff.missingRows.length}`,
        confirmLabel: `Import ${diff.missingRows.length}`,
      });
      if (!confirmed) return;

      const res = importMissingStatementRows(diff, chosenAccount.id);
      showAlert(
        "Statement Diff Complete",
        `Imported ${res.importedCount} missing transaction(s) to ${chosenAccount.name}; skipped ${res.skippedDuplicates} already-recorded entry(s).`
      );
    } finally {
      setStatementImporting(false);
    }
  };

  const handleManualResync = async () => {
    if (resyncing) return;
    setResyncing(true);
    try {
      await refreshNotifications();
      const summary = await runManualSmsResync();
      await refreshNotifications();
      await loadRulesAndDiagnostics();
      showAlert(
        "Manual Resync Complete",
        summary.logEntry.message
      );
    } catch {
      showAlert("Resync Failed", "Could not finish resynchronizing captured SMS alerts.");
    } finally {
      setResyncing(false);
    }
  };

  const handleAddTrustedSender = async () => {
    if (!newTrustedSender.trim()) return;
    try {
      const updated = await addTrustedSmsSender(newTrustedSender);
      setSenderRules(updated);
      setNewTrustedSender("");
    } catch (e: any) {
      showAlert("Invalid Sender", e?.message || "Enter a valid sender ID.");
    }
  };

  const handleAddBlockedSender = async () => {
    if (!newBlockedSender.trim()) return;
    try {
      const updated = await addBlockedSmsSender(newBlockedSender);
      setSenderRules(updated);
      setNewBlockedSender("");
    } catch (e: any) {
      showAlert("Invalid Sender", e?.message || "Enter a valid sender ID.");
    }
  };

  const autoCaptureAvailable = notificationAccess || smsReceiveAccess;
  const autoStatusColor = autoImportEnabled
    ? autoCaptureAvailable ? colors.green : colors.amber
    : colors.secondary;
  const autoStatusSurface = autoImportEnabled
    ? autoCaptureAvailable ? "rgba(16, 185, 129, 0.08)" : colors.lightGold
    : colors.card;
  const autoStatusBorder = autoImportEnabled
    ? autoCaptureAvailable ? "rgba(16, 185, 129, 0.25)" : colors.lightGold
    : colors.border;

  return (
    <View style={s.screen}>
      <ScrollView
        contentContainerStyle={[
          s.content,
          {
            paddingTop: Math.max(insets.top, Platform.OS === "web" ? 24 : 16) + 10,
            paddingBottom: Math.max(insets.bottom, 20) + 40,
          },
        ]}
      >
        {/* Header */}
        <View style={s.header}>
          <Pressable
            style={s.backBtn}
            onPress={() => safeGoBack("/finance-more")}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <Ionicons name="arrow-back" size={22} color={colors.text} />
          </Pressable>

          <Text
            style={s.headerTitle}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.82}
          >
            SMS Transaction Parser
          </Text>

          <Pressable
            style={s.refreshBtn}
            onPress={handleCheckClipboard}
            accessibilityRole="button"
            accessibilityLabel="Check clipboard"
          >
            <Ionicons name="clipboard-outline" size={20} color={colors.primary} />
          </Pressable>
        </View>

        {/* Mode Tabs */}
        <View style={s.tabBar}>
          {(
            [
              { id: "review", label: "Review & Parse" },
              { id: "rules", label: "Sender Rules" },
              { id: "diagnostics", label: "Diagnostics" },
            ] as const
          ).map((tab) => {
            const selected = activeTab === tab.id;
            return (
              <Pressable
                key={tab.id}
                style={[s.tabPill, selected && s.tabPillActive]}
                onPress={() => {
                  setActiveTab(tab.id);
                  if (tab.id !== "review") void loadRulesAndDiagnostics();
                }}
              >
                <Text style={[s.tabPillText, selected && s.tabPillTextActive]}>{tab.label}</Text>
              </Pressable>
            );
          })}
        </View>

        {activeTab === "rules" ? (
          <View style={{ gap: 14 }}>
            <View style={s.notificationPanel}>
              <Text style={s.notificationTitle}>Sender Verification Rules</Text>
              <Text style={s.notificationDescription}>
                FinanceOS checks DLT headers (e.g. AD-HDFCBK, VK-SBIINB) and known Indian bank/UPI senders alongside your custom rules before auto-importing.
              </Text>
              <View style={s.autoImportToggleRow}>
                <View style={{ flex: 1, marginRight: 12 }}>
                  <Text style={s.autoImportToggleTitle}>Require verified bank sender ID</Text>
                  <Text style={s.autoImportToggleSub}>
                    Recommended. Prevents random contacts or unknown messages from entering auto-sync.
                  </Text>
                </View>
                <Switch
                  value={senderRules.requireVerifiedSenderForAutoSync}
                  onValueChange={(value) => {
                    void saveSmsSenderRules({ requireVerifiedSenderForAutoSync: value }).then(setSenderRules);
                  }}
                  trackColor={{ false: colors.border, true: colors.primary }}
                />
              </View>
              <View style={s.autoImportToggleRow}>
                <View style={{ flex: 1, marginRight: 12 }}>
                  <Text style={s.autoImportToggleTitle}>Capture bank email alerts (Gmail / Outlook)</Text>
                  <Text style={s.autoImportToggleSub}>
                    Recovers missed SMS using bank email notifications when Android Notification Access is enabled. Promotional emails and OTPs stay filtered.
                  </Text>
                </View>
                <Switch
                  value={senderRules.allowEmailAlertNotifications === true}
                  onValueChange={(value) => {
                    void saveSmsSenderRules({ allowEmailAlertNotifications: value }).then(setSenderRules);
                  }}
                  trackColor={{ false: colors.border, true: colors.primary }}
                />
              </View>
            </View>

            <View style={s.notificationPanel}>
              <Text style={s.notificationTitle}>Trusted Custom Senders ({senderRules.trustedSenders.length})</Text>
              <View style={s.ruleInputRow}>
                <TextInput
                  style={s.ruleInput}
                  value={newTrustedSender}
                  onChangeText={setNewTrustedSender}
                  placeholder="e.g. AD-IDFCFB or KVBBNK"
                  placeholderTextColor={colors.muted}
                  autoCapitalize="characters"
                />
                <Pressable style={s.ruleAddBtn} onPress={() => void handleAddTrustedSender()}>
                  <Text style={s.ruleAddBtnText}>Add</Text>
                </Pressable>
              </View>
              {senderRules.trustedSenders.length === 0 ? (
                <Text style={s.emptyNotifications}>No custom trusted senders added yet. Major Indian banks are built in.</Text>
              ) : (
                <View style={s.ruleChipWrap}>
                  {senderRules.trustedSenders.map((senderId) => (
                    <Pressable
                      key={senderId}
                      style={s.ruleChip}
                      onPress={() => void removeTrustedSmsSender(senderId).then(setSenderRules)}
                    >
                      <Text style={s.ruleChipText}>{senderId}</Text>
                      <Ionicons name="close-circle" size={15} color={colors.primary} />
                    </Pressable>
                  ))}
                </View>
              )}
            </View>

            <View style={s.notificationPanel}>
              <Text style={s.notificationTitle}>Blocked Senders ({senderRules.blockedSenders.length})</Text>
              <View style={s.ruleInputRow}>
                <TextInput
                  style={s.ruleInput}
                  value={newBlockedSender}
                  onChangeText={setNewBlockedSender}
                  placeholder="e.g. AD-PROMO or SPAMID"
                  placeholderTextColor={colors.muted}
                  autoCapitalize="characters"
                />
                <Pressable style={[s.ruleAddBtn, { backgroundColor: colors.rose }]} onPress={() => void handleAddBlockedSender()}>
                  <Text style={s.ruleAddBtnText}>Block</Text>
                </Pressable>
              </View>
              {senderRules.blockedSenders.length === 0 ? (
                <Text style={s.emptyNotifications}>No blocked senders configured.</Text>
              ) : (
                <View style={s.ruleChipWrap}>
                  {senderRules.blockedSenders.map((senderId) => (
                    <Pressable
                      key={senderId}
                      style={[s.ruleChip, { borderColor: colors.rose }]}
                      onPress={() => void removeBlockedSmsSender(senderId).then(setSenderRules)}
                    >
                      <Text style={[s.ruleChipText, { color: colors.rose }]}>{senderId}</Text>
                      <Ionicons name="close-circle" size={15} color={colors.rose} />
                    </Pressable>
                  ))}
                </View>
              )}
            </View>
          </View>
        ) : activeTab === "diagnostics" ? (
          <View style={{ gap: 14 }}>
            <View style={s.notificationPanel}>
              <View style={s.notificationHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={s.notificationTitle}>Sync Status & Health</Text>
                  <Text style={s.notificationStatus}>
                    Last successful sync: {diagnostics.lastSuccessfulSyncAt ? new Date(diagnostics.lastSuccessfulSyncAt).toLocaleString() : "Never"}
                  </Text>
                  <Text style={s.notificationStatus}>
                    Permissions: SMS {smsReceiveAccess ? "Granted" : "Off"} · Notifications {notificationAccess ? "Granted" : "Off"}
                  </Text>
                </View>
                <Pressable
                  style={s.ruleAddBtn}
                  onPress={() => void handleManualResync()}
                  disabled={resyncing}
                >
                  <Text style={s.ruleAddBtnText}>{resyncing ? "Syncing…" : "Resync Now"}</Text>
                </Pressable>
              </View>
              {(diagnostics.logs.length > 0 || diagnostics.failedMessages.length > 0) && (
                <Pressable
                  style={[s.clearRecordedBtn, { marginTop: 10 }]}
                  onPress={() => {
                    void clearSmsSyncDiagnostics().then(loadRulesAndDiagnostics);
                  }}
                >
                  <Ionicons name="trash-outline" size={14} color={colors.green} />
                  <Text style={s.clearRecordedText}>Clear Diagnostics History</Text>
                </Pressable>
              )}
            </View>

            <View style={s.notificationPanel}>
              <Text style={s.notificationTitle}>Sync History ({diagnostics.logs.length})</Text>
              {diagnostics.logs.length === 0 ? (
                <Text style={s.emptyNotifications}>No sync runs recorded yet.</Text>
              ) : (
                diagnostics.logs.slice(0, 15).map((log) => (
                  <View key={log.id} style={s.notificationItem}>
                    <View style={s.notificationItemHeading}>
                      <Text style={s.notificationItemTitle}>
                        {log.trigger.toUpperCase()} · {log.status.toUpperCase()}
                      </Text>
                      <Text style={s.notificationTime}>{new Date(log.timestamp).toLocaleString()}</Text>
                    </View>
                    <Text style={s.notificationRawText}>{log.message}</Text>
                  </View>
                ))
              )}
            </View>

            <View style={s.notificationPanel}>
              <Text style={s.notificationTitle}>Filtered / Failed Message Log ({diagnostics.failedMessages.length})</Text>
              {diagnostics.failedMessages.length === 0 ? (
                <Text style={s.emptyNotifications}>No filtered or failed messages recorded.</Text>
              ) : (
                diagnostics.failedMessages.slice(0, 20).map((item) => (
                  <View key={item.id} style={s.notificationItem}>
                    <View style={s.notificationItemHeading}>
                      <Text style={s.notificationItemTitle}>
                        {item.sender} · {item.messageClass.toUpperCase()}
                      </Text>
                      <Text style={s.notificationTime}>{new Date(item.timestamp).toLocaleString()}</Text>
                    </View>
                    <Text style={s.notificationNeedsReview}>{item.stage}: {item.reason}</Text>
                    <Text style={s.notificationRawText}>{item.snippet}</Text>
                  </View>
                ))
              )}
            </View>
          </View>
        ) : (
          <>
        {/* Manual clipboard and paste workflow */}
        <View style={[s.liveStatusBanner, { backgroundColor: autoStatusSurface, borderColor: autoStatusBorder }]}>
          <View style={s.liveStatusTop}>
            <View style={[s.livePulseDot, { backgroundColor: autoStatusColor }]} />
            <Text style={[s.liveStatusTitle, { color: autoStatusColor }]}>
              {autoImportEnabled && autoCaptureAvailable
                ? "AUTOMATIC IMPORT ACTIVE"
                : autoImportEnabled
                  ? "ENABLE ANDROID ACCESS"
                  : "REVIEW ONLY"}
            </Text>
          </View>
          <Text style={s.liveStatusSub}>
            {autoImportEnabled && autoCaptureAvailable
              ? "New verified bank messages are synced safely. Reversals, OTPs, promos, and ambiguous accounts stay out of auto-income."
              : autoImportEnabled
                ? "Enable SMS or notification access in Settings to capture new finance messages automatically."
                : "Automatic import is off. Review captured transaction messages and save them when ready."}
          </Text>
          <Text style={[s.liveStatusSub, { marginTop: 4, fontWeight: "700" }]}>
            Last sync: {diagnostics.lastSuccessfulSyncAt ? new Date(diagnostics.lastSuccessfulSyncAt).toLocaleString() : "Not run yet"} · Filtered log: {diagnostics.failedMessages.length}
          </Text>
          <View style={s.autoImportToggleRow}>
            <View style={{ flex: 1, marginRight: 12 }}>
              <Text style={s.autoImportToggleTitle}>Add clear transactions automatically</Text>
              <Text style={s.autoImportToggleSub}>
                Off keeps captured messages for you to review. Only verified completed transactions with a clear account can auto-import.
              </Text>
            </View>
            <Switch
              value={autoImportEnabled}
              disabled={autoImportUpdating || Platform.OS !== "android"}
              onValueChange={(enabled) => void toggleAutomaticImport(enabled)}
              accessibilityLabel="Automatically add clear finance transactions"
              accessibilityState={{ checked: autoImportEnabled, disabled: autoImportUpdating || Platform.OS !== "android" }}
              trackColor={{ false: colors.border, true: colors.primary }}
            />
          </View>
        </View>

        <View style={s.notificationPanel}>
          <View style={s.notificationHeader}>
            <View style={{ flex: 1 }}>
              <Text style={s.notificationTitle}>Transaction notifications</Text>
              <Text style={s.notificationStatus}>
                {notificationAccess && smsReceiveAccess
                  ? "SMS and notification access enabled"
                  : notificationAccess
                    ? "Notification access enabled"
                    : smsReceiveAccess
                      ? "SMS access enabled"
                      : "Android access not enabled"}
              </Text>
            </View>
            <Ionicons name={notificationAccess ? "notifications" : "notifications-off-outline"} size={21} color={notificationAccess ? colors.green : colors.secondary} />
          </View>
          <Text style={s.notificationDescription}>
            FinanceOS captures new SMS and finance notifications on this device and stores matched text encrypted. With automatic import enabled, clear transactions are recorded without a review tap; messages with unclear amounts or accounts stay here. Old inbox messages are not read.
          </Text>
          {isNotificationCaptureAvailable() ? (
            <Pressable
              style={[s.notificationAction, loadingNotifications && { opacity: 0.6 }]}
              disabled={loadingNotifications}
              onPress={() => {
                if (autoCaptureAvailable) void handleSyncNotifications();
                else router.push("/settings");
              }}
              accessibilityRole="button"
              accessibilityLabel={autoCaptureAvailable ? "Sync captured financial messages" : "Set up message capture in Settings"}
              accessibilityState={{ busy: loadingNotifications, disabled: loadingNotifications }}
            >
              <Ionicons name={autoCaptureAvailable ? "sync-outline" : "settings-outline"} size={17} color={colors.primary} />
              <Text style={s.notificationActionText}>
                {loadingNotifications ? "Checking…" : autoCaptureAvailable ? "Sync notifications" : "Set up in Settings"}
              </Text>
            </Pressable>
          ) : (
            <Text style={s.notificationStatus}>Automatic notification capture is available in the Android app only.</Text>
          )}

          {notificationError ? (
            <Text style={s.notificationNeedsReview} accessibilityRole="alert">
              Could not refresh captured notifications. Existing alerts are being kept; try Sync again.
            </Text>
          ) : null}

          {autoCaptureAvailable && capturedNotifications.length === 0 ? (
            <Text style={s.emptyNotifications}>No transaction notifications waiting for review.</Text>
          ) : null}
          {hasDuplicateCaptured ? (
            <Pressable
              style={s.clearRecordedBtn}
              onPress={() => void handleClearAlreadyRecordedQueue()}
              accessibilityRole="button"
              accessibilityLabel="Remove notifications already saved in ledger"
            >
              <Ionicons name="checkmark-done-outline" size={15} color={colors.green} />
              <Text style={s.clearRecordedText}>Clear Already-Recorded Alerts</Text>
            </Pressable>
          ) : null}
          {hasUnconfirmedCaptured ? (
            <Pressable
              style={[s.clearRecordedBtn, { borderColor: colors.border, backgroundColor: colors.lightGold }]}
              onPress={() => void handleDismissUnconfirmedQueue()}
              accessibilityRole="button"
              accessibilityLabel="Dismiss promotional or non-transaction alerts"
            >
              <Ionicons name="trash-outline" size={15} color={colors.gold} />
              <Text style={[s.clearRecordedText, { color: colors.gold }]}>Dismiss Non-Transaction Alerts</Text>
            </Pressable>
          ) : null}
          {parsedCapturedItems.map(({ notification, parsed }) => {
            return (
              <View key={notification.id} style={s.notificationItem}>
                <View style={s.notificationItemHeading}>
                  <Text style={s.notificationItemTitle} numberOfLines={1}>{notification.title || notification.packageName}</Text>
                  <Text style={s.notificationTime}>{new Date(notification.postedAt).toLocaleString()}</Text>
                </View>
                <Text style={s.notificationRawText}>{stripInvisibleNotificationText(notification.text)}</Text>
                {parsed ? (
                  <Text style={s.notificationParsed}>
                    {parsed.type === "income" ? "Credit" : "Debit"} · {parsed.merchant} · {formatINR(parsed.amount)}
                  </Text>
                ) : (
                  <Text style={s.notificationNeedsReview}>Not confirmed as a completed transaction. It will not be auto-added.</Text>
                )}
                <View style={s.notificationButtons}>
                  <Pressable style={s.notificationReviewButton} onPress={() => reviewCapturedNotification(notification)} accessibilityRole="button" accessibilityLabel={`Review notification from ${notification.title || notification.packageName}`}>
                    <Text style={s.notificationReviewText}>{parsed ? "Review transaction" : "Review manually"}</Text>
                  </Pressable>
                  <Pressable style={s.notificationDismissButton} onPress={() => void dismissCapturedNotification(notification.id)} accessibilityRole="button" accessibilityLabel="Remove captured notification">
                    <Text style={s.notificationDismissText}>Dismiss</Text>
                  </Pressable>
                </View>
              </View>
            );
          })}
        </View>

        {/* Missed SMS Recovery: Balance Drift Alerts & Bank Statement Diff */}
        {balanceDriftAlerts.length > 0 && (
          <View style={[s.notificationPanel, { borderColor: "rgba(245, 158, 11, 0.45)", backgroundColor: colors.lightGold }]}>
            <View style={s.notificationHeader}>
              <View style={{ flex: 1 }}>
                <Text style={[s.notificationTitle, { color: colors.amber }]}>
                  Possible Missed SMS Detected ({balanceDriftAlerts.length})
                </Text>
                <Text style={s.notificationStatus}>
                  Your latest bank Avl Bal differs from FinanceOS expected balance.
                </Text>
              </View>
              <Ionicons name="warning-outline" size={21} color={colors.amber} />
            </View>
            {balanceDriftAlerts.map((drift) => (
              <View key={drift.id} style={[s.notificationItem, { backgroundColor: colors.card }]}>
                <View style={s.notificationItemHeading}>
                  <Text style={s.notificationItemTitle}>{drift.accountName}</Text>
                  <Text style={[s.notificationParsed, { color: drift.direction === "missing_expense" ? colors.rose : colors.green }]}>
                    {drift.direction === "missing_expense" ? "-" : "+"}
                    {formatCurrency(drift.gapAmount, hideBalances)} gap
                  </Text>
                </View>
                <Text style={s.notificationRawText}>
                  Expected after {drift.triggerMerchant || "last txn"}: {formatCurrency(drift.expectedBalance, hideBalances)} · Bank Avl Bal: {formatCurrency(drift.reportedAvailableBalance, hideBalances)}
                </Text>
                <View style={s.notificationButtons}>
                  <Pressable
                    style={s.notificationReviewButton}
                    onPress={() => void handleResolveDrift(drift, "record_missing")}
                  >
                    <Text style={s.notificationReviewText}>Log Missing {formatINR(drift.gapAmount)}</Text>
                  </Pressable>
                  <Pressable
                    style={s.notificationDismissButton}
                    onPress={() => void handleResolveDrift(drift, "adjust_only")}
                  >
                    <Text style={s.notificationDismissText}>Calibrate Bal</Text>
                  </Pressable>
                  <Pressable
                    style={s.notificationDismissButton}
                    onPress={() => void handleResolveDrift(drift, "dismiss")}
                  >
                    <Text style={s.notificationDismissText}>Dismiss</Text>
                  </Pressable>
                </View>
              </View>
            ))}
          </View>
        )}

        <View style={s.notificationPanel}>
          <View style={s.notificationHeader}>
            <View style={{ flex: 1 }}>
              <Text style={s.notificationTitle}>Missed an SMS? Recover from Bank Statement</Text>
              <Text style={s.notificationStatus}>
                Upload a CSV/TSV export from your bank (HDFC, SBI, ICICI, Axis, Kotak). FinanceOS matches UTRs/dates and imports only missed entries.
              </Text>
            </View>
            <Ionicons name="document-text-outline" size={21} color={colors.primary} />
          </View>
          <Pressable
            style={[s.notificationAction, statementImporting && { opacity: 0.6 }]}
            disabled={statementImporting}
            onPress={() => void handleStatementRecoveryImport()}
            accessibilityRole="button"
            accessibilityLabel="Import bank statement CSV to recover missed SMS transactions"
          >
            <Ionicons name="cloud-upload-outline" size={17} color={colors.primary} />
            <Text style={s.notificationActionText}>
              {statementImporting ? "Checking statement…" : "Import Bank Statement CSV"}
            </Text>
          </Pressable>
        </View>

        {/* Clipboard Detected Floating Banner */}
        {clipboardAlert && (
          <View style={s.clipboardCard}>
            <View style={s.clipboardHeader}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <Ionicons name="flash" size={16} color={colors.primary} />
                <Text style={s.clipboardHeading}>Clipboard Message Found</Text>
              </View>
              <Pressable onPress={() => setClipboardAlert(null)} accessibilityRole="button" accessibilityLabel="Dismiss clipboard message">
                <Ionicons name="close" size={18} color={colors.secondary} />
              </Pressable>
            </View>

            <View style={s.clipboardBody}>
              <View style={{ flex: 1 }}>
                <Text style={s.clipboardMerchant}>{clipboardAlert.merchant}</Text>
                <Text style={s.clipboardMeta}>
                  {clipboardAlert.bankName} · {clipboardAlert.paymentMethod}
                  {clipboardAlert.accountTail ? ` · A/c **${clipboardAlert.accountTail}` : ""}
                </Text>
              </View>
              <Text
                style={[
                  s.clipboardAmount,
                  { color: clipboardAlert.type === "income" ? colors.green : colors.rose },
                ]}
              >
                {clipboardAlert.type === "income" ? "+" : "-"}
                {formatCurrency(clipboardAlert.amount, hideBalances)}
              </Text>
            </View>

            <Pressable
              style={s.clipboardAddBtn}
              onPress={() => {
                void handleImportItem(clipboardAlert);
                setClipboardAlert(null);
              }}
            >
              <Text style={s.clipboardAddBtnText}>Save Reviewed Transaction</Text>
            </Pressable>
          </View>
        )}

        <>
            {/* Input Box */}
            <Text style={s.inputLabel}>PASTE BANK TRANSACTION SMS</Text>
            <TextInput
              style={s.textArea}
              multiline
              value={inputText}
              onChangeText={setInputText}
              placeholder="Paste SMS here e.g.&#10;Rs. 450.00 debited from A/C **4821 to SWIGGY on 21-Oct-26 via UPI. Ref 4291802912."
              placeholderTextColor={colors.muted}
            />

            <View style={s.actionRow}>
              <Pressable style={s.parseBtn} onPress={handleParseInput}>
                <Ionicons name="sparkles" size={16} color={colors.onPrimary} />
                <Text style={s.parseBtnText}>Parse & Categorize SMS</Text>
              </Pressable>

              <Pressable
                style={s.clipboardPasteBtn}
                onPress={async () => {
                  const txt = await Clipboard.getStringAsync();
                  if (txt) {
                    setPendingNotification(null);
                    setInputText(txt);
                    const multiple = parseMultipleSMS(txt);
                    if (multiple.length) {
                      setParsedList(multiple);
                    } else {
                      const single = parseFinancialSMS(txt);
                      if (single) setParsedList([single]);
                    }
                  }
                }}
              >
                <Ionicons name="clipboard" size={16} color={colors.primary} />
                <Text style={s.clipboardPasteBtnText}>Paste</Text>
              </Pressable>
            </View>

            <View style={{ marginBottom: 14 }}>
              <Text style={s.inputLabel}>QUICK TEST WITH INDIAN BANK SMS PRESETS</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                {SAMPLE_INDIAN_SMS_PRESETS.map((preset) => (
                  <Pressable
                    key={`${preset.sender}-${preset.bank}`}
                    style={s.presetPill}
                    onPress={() => {
                      setPendingNotification(null);
                      setInputText(preset.text);
                      const parsed = parseFinancialSMS(preset.text, preset.sender);
                      setParsedList(parsed ? [parsed] : []);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={`Load sample SMS from ${preset.bank}`}
                  >
                    <Ionicons
                      name={preset.type === "income" ? "arrow-down-circle-outline" : "arrow-up-circle-outline"}
                      size={13}
                      color={preset.type === "income" ? colors.green : colors.primary}
                    />
                    <Text style={s.presetPillText}>{preset.bank}</Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>

            {accounts.length === 0 ? (
              <Text style={{ color: colors.secondary, fontSize: 12, marginTop: 10 }}>
                Add an account before importing parsed transactions.
              </Text>
            ) : accounts.length > 0 ? (
              <View style={{ marginTop: 14 }}>
                <Text style={s.inputLabel}>FALLBACK ACCOUNT FOR UNMATCHED MESSAGES</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                  <Pressable
                    onPress={() => {
                      setTargetAccountId(undefined);
                      void updateSmsAutoImportPreferences({ defaultAccountId: null });
                    }}
                    accessibilityRole="button"
                    accessibilityLabel="Keep unmatched messages in review"
                    accessibilityState={{ selected: !targetAccountId }}
                    style={{
                      paddingHorizontal: 12,
                      paddingVertical: 8,
                      borderRadius: 12,
                      borderWidth: 1,
                      borderColor: !targetAccountId ? colors.primary : colors.border,
                      backgroundColor: !targetAccountId ? colors.lightBlue : colors.card,
                    }}
                  >
                    <Text style={{ color: !targetAccountId ? colors.primary : colors.text, fontSize: 12, fontWeight: "700" }}>
                      No fallback · Review
                    </Text>
                  </Pressable>
                  {accounts.map((account) => {
                    const selected = targetAccountId === account.id;
                    return (
                      <Pressable
                        key={account.id}
                        onPress={() => {
                          setTargetAccountId(account.id);
                          void updateSmsAutoImportPreferences({ defaultAccountId: account.id });
                        }}
                        accessibilityRole="button"
                        accessibilityLabel={`Import unmatched messages to ${account.name}`}
                        accessibilityState={{ selected }}
                        style={{
                          paddingHorizontal: 12,
                          paddingVertical: 8,
                          borderRadius: 12,
                          borderWidth: 1,
                          borderColor: selected ? colors.primary : colors.border,
                          backgroundColor: selected ? colors.lightBlue : colors.card,
                        }}
                      >
                        <Text style={{ color: selected ? colors.primary : colors.text, fontSize: 12, fontWeight: "700" }}>
                          {account.name}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>
            ) : null}

            {/* Parsed Results Stack */}
            {parsedList.length > 0 && (
              <View style={s.resultsContainer}>
                <View style={s.resultsHeader}>
                  <Text style={s.resultsTitle}>
                    Extracted Transactions ({parsedList.length})
                  </Text>
                  {parsedList.length > 1 && (
                    <Pressable onPress={() => void handleImportAll()} disabled={importing}>
                      <Text style={s.importAllLink}>{importing ? "Importing…" : "Import All to Ledger"}</Text>
                    </Pressable>
                  )}
                </View>

                {parsedList.map((item) => {
                  const isImported = importedIds.has(item.id);
                  const isIncome = item.type === "income";

                  return (
                    <View key={item.id} style={s.parsedCard}>
                      <View style={s.cardTopRow}>
                        <View
                          style={[
                            s.typeBadge,
                            {
                              backgroundColor: isIncome
                                ? "rgba(16, 185, 129, 0.15)"
                                : "rgba(244, 63, 94, 0.15)",
                            },
                          ]}
                        >
                          <Ionicons
                            name={isIncome ? "arrow-down-circle" : "arrow-up-circle"}
                            size={12}
                            color={isIncome ? colors.green : colors.rose}
                          />
                          <Text
                            style={[
                              s.typeBadgeText,
                              { color: isIncome ? colors.green : colors.rose },
                            ]}
                          >
                            {isIncome ? "Inflow (Credit)" : "Outflow (Debit)"}
                          </Text>
                        </View>

                        <Text style={s.bankTagText}>{item.bankName}</Text>
                      </View>

                      <View style={s.cardBodyRow}>
                        <View style={{ flex: 1, marginRight: 10 }}>
                          <Text style={s.cardMerchant}>{item.merchant}</Text>
                          <View style={s.cardTagsRow}>
                            <View style={s.tagPill}>
                              <Text style={s.tagPillText}>{item.messageClass.toUpperCase()}</Text>
                            </View>
                            <View style={s.tagPill}>
                              <Text style={s.tagPillText}>{item.category}</Text>
                            </View>
                            <View style={s.tagPill}>
                              <Text style={s.tagPillText}>{item.paymentMethod}</Text>
                            </View>
                            {item.accountTail && (
                              <View style={s.tagPill}>
                                <Text style={s.tagPillText}>A/c **{item.accountTail}</Text>
                              </View>
                            )}
                            {item.transactionTime && (
                              <View style={s.tagPill}>
                                <Text style={s.tagPillText}>{item.transactionTime}</Text>
                              </View>
                            )}
                            {item.senderVerified && (
                              <View style={[s.tagPill, { backgroundColor: "rgba(16, 185, 129, 0.14)" }]}>
                                <Text style={[s.tagPillText, { color: colors.green }]}>Verified Sender</Text>
                              </View>
                            )}
                          </View>
                          {item.availableBalance !== undefined && (
                            <Text style={[s.refText, { marginTop: 4 }]}>
                              Avail Bal: {formatCurrency(item.availableBalance, hideBalances)}
                            </Text>
                          )}
                          {item.autoImportBlockedReason ? (
                            <Text style={[s.refText, { color: colors.amber, marginTop: 3 }]}>
                              {item.autoImportBlockedReason}
                            </Text>
                          ) : null}
                        </View>

                        <Text
                          style={[
                            s.cardAmount,
                            { color: isIncome ? colors.green : colors.rose },
                          ]}
                        >
                          {isIncome ? "+" : "-"}
                          {formatCurrency(item.amount, hideBalances)}
                        </Text>
                      </View>

                      {item.rawText ? <Text style={s.rawMessagePreview}>{item.rawText}</Text> : null}

                      <View style={s.cardFooterRow}>
                        <View style={{ flex: 1, marginRight: 8 }}>
                          <Text style={s.refText}>Ref: {item.referenceNo || "Not provided"}</Text>
                          <Text style={s.refText}>
                            {(() => {
                              try {
                                return `Account: ${resolveSmsImportAccount(accounts, item, targetAccountId).name}`;
                              } catch {
                                return "Choose an account before saving";
                              }
                            })()}
                          </Text>
                        </View>

                        <Pressable
                          style={[s.itemSyncBtn, isImported && s.itemSyncBtnDone]}
                          disabled={isImported}
                          onPress={() => void handleImportItem(item)}
                        >
                          <Ionicons
                            name={isImported ? "checkmark-circle" : "arrow-forward"}
                            size={14}
                            color={isImported ? colors.green : colors.onPrimary}
                          />
                          <Text
                            style={[
                              s.itemSyncBtnText,
                              isImported && { color: colors.green },
                            ]}
                          >
                            {isImported ? "Recorded" : "Save to Ledger"}
                          </Text>
                        </Pressable>
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
          </>
          </>
        )}
      </ScrollView>
    </View>
  );
}

function createStyles(colors: ThemeColors) {
  return StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: colors.background,
    },
    content: {
      paddingHorizontal: 16,
    },
    header: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 16,
    },
    backBtn: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: colors.card,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: colors.border,
    },
    headerTitle: {
      flex: 1,
      fontSize: 18,
      fontWeight: "800",
      color: colors.text,
      letterSpacing: -0.3,
      textAlign: "center",
      marginHorizontal: 8,
    },
    refreshBtn: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: colors.card,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: colors.border,
    },
    liveStatusBanner: {
      backgroundColor: "rgba(16, 185, 129, 0.08)",
      borderRadius: 16,
      padding: 14,
      borderWidth: 1,
      borderColor: "rgba(16, 185, 129, 0.25)",
      marginBottom: 14,
    },
    liveStatusTop: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      marginBottom: 4,
    },
    livePulseDot: {
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: colors.green,
    },
    liveStatusTitle: {
      fontSize: 11,
      fontWeight: "900",
      color: colors.green,
      letterSpacing: 0.8,
    },
    liveStatusSub: {
      fontSize: 11.5,
      color: colors.secondary,
      lineHeight: 16,
    },
    autoImportToggleRow: {
      flexDirection: "row",
      alignItems: "center",
      borderTopWidth: 1,
      borderTopColor: colors.border,
      marginTop: 12,
      paddingTop: 12,
    },
    autoImportToggleTitle: {
      color: colors.text,
      fontSize: 13,
      lineHeight: 18,
      fontWeight: "800",
    },
    autoImportToggleSub: {
      color: colors.secondary,
      fontSize: 11,
      lineHeight: 16,
      marginTop: 3,
    },
    notificationPanel: {
      backgroundColor: colors.card,
      borderRadius: 16,
      padding: 14,
      borderWidth: 1,
      borderColor: colors.border,
      marginBottom: 16,
      gap: 10,
    },
    notificationHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 10,
    },
    notificationTitle: {
      fontSize: 14,
      fontWeight: "800",
      color: colors.text,
    },
    notificationStatus: {
      fontSize: 11,
      color: colors.secondary,
      marginTop: 2,
    },
    notificationDescription: {
      fontSize: 11.5,
      lineHeight: 16,
      color: colors.secondary,
    },
    notificationAction: {
      minHeight: 40,
      borderRadius: 11,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 7,
      paddingHorizontal: 10,
    },
    notificationActionText: {
      fontSize: 12,
      color: colors.primary,
      fontWeight: "800",
    },
    emptyNotifications: {
      fontSize: 12,
      color: colors.secondary,
      textAlign: "center",
      paddingVertical: 8,
    },
    notificationItem: {
      borderTopWidth: 1,
      borderTopColor: colors.border,
      paddingTop: 10,
      gap: 7,
    },
    notificationItemHeading: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      gap: 8,
    },
    notificationItemTitle: {
      flex: 1,
      color: colors.text,
      fontSize: 12,
      fontWeight: "800",
    },
    notificationTime: {
      fontSize: 10,
      color: colors.muted,
    },
    notificationRawText: {
      fontSize: 11,
      lineHeight: 16,
      color: colors.secondary,
    },
    notificationParsed: {
      color: colors.green,
      fontSize: 11,
      fontWeight: "700",
    },
    notificationNeedsReview: {
      color: colors.gold,
      fontSize: 11,
      fontWeight: "700",
    },
    notificationButtons: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
    },
    notificationReviewButton: {
      minHeight: 36,
      borderRadius: 10,
      backgroundColor: colors.primary,
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: 12,
    },
    notificationReviewText: {
      color: colors.onPrimary,
      fontSize: 11,
      fontWeight: "800",
    },
    notificationDismissButton: {
      minHeight: 36,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: 12,
    },
    notificationDismissText: {
      color: colors.secondary,
      fontSize: 11,
      fontWeight: "700",
    },
    clipboardCard: {
      backgroundColor: colors.card,
      borderRadius: 16,
      padding: 14,
      borderWidth: 1,
      borderColor: "rgba(56, 189, 248, 0.35)",
      marginBottom: 14,
    },
    clipboardHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 8,
    },
    clipboardHeading: {
      fontSize: 12,
      fontWeight: "800",
      color: colors.primary,
    },
    clipboardBody: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 10,
    },
    clipboardMerchant: {
      fontSize: 15,
      fontWeight: "900",
      color: colors.text,
    },
    clipboardMeta: {
      fontSize: 11,
      color: colors.secondary,
      marginTop: 2,
    },
    clipboardAmount: {
      fontSize: 18,
      fontWeight: "900",
    },
    clipboardAddBtn: {
      backgroundColor: colors.primary,
      paddingVertical: 10,
      borderRadius: 10,
      alignItems: "center",
    },
    clipboardAddBtnText: {
      fontSize: 12.5,
      fontWeight: "900",
      color: colors.onPrimary,
    },
    inputLabel: {
      fontSize: 10,
      fontWeight: "800",
      color: colors.muted,
      letterSpacing: 0.5,
      marginBottom: 6,
    },
    textArea: {
      backgroundColor: colors.card,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 12,
      color: colors.text,
      fontSize: 13,
      minHeight: 110,
      textAlignVertical: "top",
      marginBottom: 10,
    },
    actionRow: {
      flexDirection: "row",
      gap: 10,
      marginBottom: 18,
    },
    parseBtn: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      backgroundColor: colors.primary,
      paddingVertical: 12,
      borderRadius: 12,
    },
    parseBtnText: {
      fontSize: 13,
      fontWeight: "900",
      color: colors.onPrimary,
    },
    clipboardPasteBtn: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      backgroundColor: colors.card,
      paddingHorizontal: 16,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: colors.border,
    },
    clipboardPasteBtnText: {
      fontSize: 13,
      fontWeight: "800",
      color: colors.text,
    },
    resultsContainer: {
      gap: 10,
    },
    resultsHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 6,
    },
    resultsTitle: {
      fontSize: 14,
      fontWeight: "800",
      color: colors.text,
    },
    importAllLink: {
      fontSize: 12,
      fontWeight: "800",
      color: colors.primary,
    },
    parsedCard: {
      backgroundColor: colors.card,
      borderRadius: 16,
      padding: 14,
      borderWidth: 1,
      borderColor: colors.border,
    },
    cardTopRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 8,
    },
    typeBadge: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      paddingHorizontal: 7,
      paddingVertical: 3,
      borderRadius: 6,
    },
    typeBadgeText: {
      fontSize: 10,
      fontWeight: "800",
    },
    bankTagText: {
      fontSize: 11,
      fontWeight: "700",
      color: colors.secondary,
    },
    rawMessagePreview: {
      color: colors.secondary,
      fontSize: 11,
      lineHeight: 16,
      marginTop: 4,
      marginBottom: 8,
    },
    cardBodyRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 10,
    },
    cardMerchant: {
      fontSize: 15,
      fontWeight: "900",
      color: colors.text,
      marginBottom: 4,
    },
    cardTagsRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 6,
    },
    tagPill: {
      backgroundColor: colors.background,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 7,
      paddingVertical: 2,
      borderRadius: 5,
    },
    tagPillText: {
      fontSize: 10,
      color: colors.secondary,
      fontWeight: "600",
    },
    cardAmount: {
      fontSize: 20,
      fontWeight: "900",
    },
    cardFooterRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      paddingTop: 8,
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
    refText: {
      fontSize: 10.5,
      color: colors.muted,
      fontWeight: "600",
    },
    itemSyncBtn: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      backgroundColor: colors.primary,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 8,
    },
    itemSyncBtnDone: {
      backgroundColor: "rgba(16, 185, 129, 0.15)",
      borderWidth: 1,
      borderColor: "rgba(16, 185, 129, 0.3)",
    },
    itemSyncBtnText: {
      fontSize: 11,
      fontWeight: "900",
      color: colors.onPrimary,
    },
    clearRecordedBtn: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      paddingVertical: 8,
      borderRadius: 10,
      backgroundColor: "rgba(16, 185, 129, 0.1)",
      borderWidth: 1,
      borderColor: "rgba(16, 185, 129, 0.25)",
    },
    clearRecordedText: {
      fontSize: 11.5,
      fontWeight: "800",
      color: colors.green,
    },
    presetPill: {
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      paddingHorizontal: 10,
      paddingVertical: 7,
      borderRadius: 10,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
    },
    presetPillText: {
      fontSize: 11.5,
      fontWeight: "700",
      color: colors.text,
    },
    tabBar: {
      flexDirection: "row",
      gap: 8,
      marginBottom: 14,
    },
    tabPill: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 9,
      borderRadius: 12,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
    },
    tabPillActive: {
      backgroundColor: colors.lightBlue,
      borderColor: colors.primary,
    },
    tabPillText: {
      fontSize: 12,
      fontWeight: "700",
      color: colors.secondary,
    },
    tabPillTextActive: {
      color: colors.primary,
      fontWeight: "800",
    },
    ruleInputRow: {
      flexDirection: "row",
      gap: 8,
      marginBottom: 10,
    },
    ruleInput: {
      flex: 1,
      height: 40,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.background,
      paddingHorizontal: 12,
      color: colors.text,
      fontSize: 13,
      fontWeight: "700",
    },
    ruleAddBtn: {
      height: 40,
      paddingHorizontal: 14,
      borderRadius: 10,
      backgroundColor: colors.primary,
      alignItems: "center",
      justifyContent: "center",
    },
    ruleAddBtnText: {
      color: colors.onPrimary,
      fontSize: 12.5,
      fontWeight: "800",
    },
    ruleChipWrap: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
    },
    ruleChip: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: colors.primary,
      backgroundColor: colors.background,
    },
    ruleChipText: {
      fontSize: 12,
      fontWeight: "700",
      color: colors.primary,
    },
  });
}
