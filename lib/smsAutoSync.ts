import AsyncStorage from "@react-native-async-storage/async-storage";
import { getPrivateStorageKey, getPrivateStorageUserId } from "./privateStorage";
import { Account } from "./types";
import {
  CapturedFinanceNotification,
  getCapturedFinanceNotifications,
  removeCapturedFinanceNotifications,
} from "./financeNotificationCapture";
import {
  composeNotificationText,
  importParsedSMSAlert,
  inspectSmsMessage,
  ParsedSMSAlert,
} from "./smsTracker";
import {
  getSmsSenderRules,
  recordFailedSmsDiagnostic,
  recordSmsSyncLog,
  SmsSyncLogEntry,
  syncSenderRulesToNative,
} from "./smsSenderRules";
import {
  getReconciliationPreferences,
  matchIncomingSmsWithVoiceEntry,
  mergeIncomingSmsIntoVoiceTransaction,
} from "./voiceSmsReconciler";
import { useFinanceStore } from "./store";

const PREFERENCES_KEY = "financeos_sms_auto_import_v1";

export type SmsAutoImportPreferences = {
  enabled: boolean;
  enabledAt: number;
  defaultAccountId: string | null;
  userSetEnabled: boolean;
};

export type SmsManualResyncResult = {
  scannedCount: number;
  importedCount: number;
  duplicateCount: number;
  heldForReviewCount: number;
  rejectedCount: number;
  errorCount: number;
  logEntry: SmsSyncLogEntry;
};

let processing: Promise<SmsManualResyncResult> | null = null;
let processingGeneration = 0;
const preferenceListeners = new Set<(preferences: SmsAutoImportPreferences) => void>();
const loggedDiagnosticKeys = new Set<string>();
const UPI_PAYMENT_APP_KEYS = new Set(["gpay", "phonepe", "paytm", "amazonpay", "cred"]);

function createTransientSyncLog(entry: Omit<SmsSyncLogEntry, "id" | "timestamp">): SmsSyncLogEntry {
  return {
    ...entry,
    id: `sms-log-noop-${Date.now()}`,
    timestamp: new Date().toISOString(),
  };
}

async function recordDiagnosticOnce(
  notificationId: string,
  trigger: "auto" | "manual" | "background",
  entry: Parameters<typeof recordFailedSmsDiagnostic>[0]
) {
  const key = `${notificationId}|${entry.stage}|${entry.reason}`;
  if (trigger !== "manual" && loggedDiagnosticKeys.has(key)) return;
  loggedDiagnosticKeys.add(key);
  if (loggedDiagnosticKeys.size > 300) {
    const oldest = loggedDiagnosticKeys.values().next().value;
    if (oldest) loggedDiagnosticKeys.delete(oldest);
  }
  await recordFailedSmsDiagnostic(entry);
}

function scopedPreferencesKey(): string {
  return getPrivateStorageKey(PREFERENCES_KEY);
}

async function savePreferences(value: SmsAutoImportPreferences) {
  await AsyncStorage.setItem(scopedPreferencesKey(), JSON.stringify(value));
  preferenceListeners.forEach((listener) => listener(value));
  return value;
}

export function subscribeToSmsAutoImportPreferences(
  listener: (preferences: SmsAutoImportPreferences) => void
): () => void {
  preferenceListeners.add(listener);
  return () => preferenceListeners.delete(listener);
}

export async function getSmsAutoImportPreferences(): Promise<SmsAutoImportPreferences> {
  const key = scopedPreferencesKey();
  const isLocal = getPrivateStorageUserId() === null;
  try {
    let raw = await AsyncStorage.getItem(key);
    if (!raw && isLocal) {
      raw = await AsyncStorage.getItem(PREFERENCES_KEY);
    }
    if (!raw) {
      // Automatic ledger writes are opt-in. Captured items stay available for review.
      const defaults: SmsAutoImportPreferences = {
        enabled: false,
        enabledAt: Date.now(),
        defaultAccountId: null,
        userSetEnabled: false,
      };
      await AsyncStorage.setItem(key, JSON.stringify(defaults));
      return defaults;
    }

    const parsed = JSON.parse(raw) as Partial<SmsAutoImportPreferences>;
    const userSetEnabled = parsed.userSetEnabled === true;
    const normalized: SmsAutoImportPreferences = {
      enabled: userSetEnabled && parsed.enabled === true,
      enabledAt: Number.isFinite(parsed.enabledAt) ? Number(parsed.enabledAt) : Date.now(),
      defaultAccountId: typeof parsed.defaultAccountId === "string" ? parsed.defaultAccountId : null,
      userSetEnabled,
    };
    if (parsed.userSetEnabled !== true) {
      await AsyncStorage.setItem(key, JSON.stringify(normalized));
      if (isLocal) {
        await AsyncStorage.setItem(PREFERENCES_KEY, JSON.stringify(normalized));
      }
      return normalized;
    }
    return normalized;
  } catch {
    return { enabled: false, enabledAt: Date.now(), defaultAccountId: null, userSetEnabled: false };
  }
}

export async function updateSmsAutoImportPreferences(
  updates: Partial<Pick<SmsAutoImportPreferences, "enabled" | "defaultAccountId">>
): Promise<SmsAutoImportPreferences> {
  if (updates.enabled !== undefined) processingGeneration += 1;
  const current = await getSmsAutoImportPreferences();
  const nextEnabled = updates.enabled ?? current.enabled;
  const next: SmsAutoImportPreferences = {
    ...current,
    ...updates,
    enabled: nextEnabled,
    enabledAt: nextEnabled && !current.enabled ? Date.now() : current.enabledAt,
    userSetEnabled: updates.enabled === undefined ? current.userSetEnabled : true,
  };
  return savePreferences(next);
}

function accountMatchesTail(account: Account, tail: string): boolean {
  return account.name.includes(tail) ||
    (account as Account & { accountNumber?: string }).accountNumber?.endsWith(tail) === true;
}

const BANK_ALIASES: Array<[string, string[]]> = [
  ["hdfc", ["hdfc"]],
  ["sbi", ["sbi", "statebankofindia"]],
  ["icici", ["icici"]],
  ["axis", ["axis"]],
  ["kotak", ["kotak", "kotak811"]],
  ["pnb", ["pnb", "punjabnational"]],
  ["bob", ["bankofbaroda", "bob"]],
  ["canara", ["canara"]],
  ["indusind", ["indusind"]],
  ["idfc", ["idfc"]],
  ["yesbank", ["yesbank"]],
  ["federal", ["federal", "federalbank"]],
  ["union", ["union", "unionbank", "unionbankofindia"]],
  ["aubank", ["aubank", "ausmallfinance"]],
  ["bandhan", ["bandhan"]],
  ["paytm", ["paytm"]],
  ["phonepe", ["phonepe"]],
  ["gpay", ["gpay", "googlepay"]],
  ["amazonpay", ["amazonpay"]],
  ["cred", ["cred"]],
];

function knownBankKey(value: string | undefined): string | null {
  if (!value) return null;
  const compact = value.toLowerCase().replace(/[^a-z0-9]/g, "");
  return BANK_ALIASES.find(([, aliases]) =>
    aliases.some((alias) => compact.includes(alias))
  )?.[0] ?? null;
}

export function chooseAutomaticImportAccount(
  accounts: Account[],
  notification: CapturedFinanceNotification,
  parsedAlert: Pick<ParsedSMSAlert, "matchedAccountId" | "accountTail" | "bankName">,
  defaultAccountId: string | null
): Account | null {
  const parsedKey = knownBankKey(parsedAlert.bankName);
  const titleKey = knownBankKey(notification.title);
  const bodyKey = knownBankKey(notification.text);
  const effectivePrimaryKey =
    parsedKey && !UPI_PAYMENT_APP_KEYS.has(parsedKey)
      ? parsedKey
      : bodyKey && !UPI_PAYMENT_APP_KEYS.has(bodyKey)
        ? bodyKey
        : parsedKey ?? titleKey;
  const bankKey = effectivePrimaryKey;

  if (parsedAlert.matchedAccountId) {
    const parsedAccount = accounts.find((account) => account.id === parsedAlert.matchedAccountId);
    if (parsedAccount) {
      const accountBankKey = knownBankKey(parsedAccount.institution) ?? knownBankKey(parsedAccount.name);
      if (!bankKey || bankKey === accountBankKey) return parsedAccount;
    }
  }

  const accountTail = parsedAlert.accountTail ?? notification.text.match(
    /(?:a\/c|card|acct|acc|account)(?:\s*(?:no\.?|ending)?\s*[*Xx]*(\d{3,4}))/i
  )?.[1];
  if (accountTail) {
    const matches = accounts.filter((account) => accountMatchesTail(account, accountTail));
    if (matches.length > 1) {
      const bankMatches = bankKey
        ? matches.filter((account) =>
            knownBankKey(account.institution) === bankKey || knownBankKey(account.name) === bankKey
          )
        : matches;
      if (bankMatches.length === 1) return bankMatches[0];
      return bankMatches.find((account) => account.id === defaultAccountId) ?? null;
    }
    if (matches.length === 1) {
      const accountBankKey = knownBankKey(matches[0].institution) ?? knownBankKey(matches[0].name);
      if (!bankKey || bankKey === accountBankKey) return matches[0];
    }
  }

  if (bankKey) {
    const bankMatches = accounts.filter((account) =>
      knownBankKey(account.institution) === bankKey || knownBankKey(account.name) === bankKey
    );
    if (bankMatches.length === 1) return bankMatches[0];
    if (bankMatches.length > 1) {
      return bankMatches.find((account) => account.id === defaultAccountId) ?? null;
    }
    if (!UPI_PAYMENT_APP_KEYS.has(bankKey)) {
      return null;
    }
  }

  const selectedDefault = accounts.find((account) => account.id === defaultAccountId);
  if (selectedDefault) return selectedDefault;
  return null;
}

function findMatchingCrossAccountPeer(
  alert: ParsedSMSAlert,
  account: Account,
  existingTransactions: ReturnType<typeof useFinanceStore.getState>["transactions"]
): boolean {
  const alertTime = new Date(alert.date).getTime();
  return existingTransactions.some((tx) => {
    if (tx.accountId === account.id) return false;
    if (tx.amount !== alert.amount) return false;
    const isOppositeFlow =
      (alert.type === "income" && (tx.type === "expense" || tx.type === "transfer")) ||
      (alert.type === "expense" && (tx.type === "income" || tx.type === "transfer"));
    if (!isOppositeFlow) return false;

    const sameRef = Boolean(
      alert.referenceNo &&
        (tx.externalId?.toLowerCase().includes(alert.referenceNo.toLowerCase()) ||
          tx.tags?.includes(`ref:${alert.referenceNo.toLowerCase()}`))
    );
    if (sameRef) return true;

    const timeDiff = Math.abs(new Date(tx.date).getTime() - alertTime);
    return timeDiff < 10 * 60_000 && (tx.type === "transfer" || alert.messageClass === "bank_transfer");
  });
}

async function runSyncPipeline(
  trigger: "auto" | "manual" | "background" = "auto",
  bypassEnabledGate = false
): Promise<SmsManualResyncResult> {
  if (processing) return processing;

  const generation = processingGeneration;
  processing = (async (): Promise<SmsManualResyncResult> => {
    const preferences = await getSmsAutoImportPreferences();
    if (!bypassEnabledGate && !preferences.enabled) {
      const payload = {
        trigger,
        scannedCount: 0,
        importedCount: 0,
        duplicateCount: 0,
        heldForReviewCount: 0,
        rejectedCount: 0,
        errorCount: 0,
        status: "skipped" as const,
        message: "Automatic SMS import is off; captured alerts stay in manual review.",
      };
      const logEntry = trigger === "manual" ? await recordSmsSyncLog(payload) : createTransientSyncLog(payload);
      return {
        scannedCount: 0,
        importedCount: 0,
        duplicateCount: 0,
        heldForReviewCount: 0,
        rejectedCount: 0,
        errorCount: 0,
        logEntry,
      };
    }

    const rules = await getSmsSenderRules();
    await syncSenderRulesToNative(rules);

    const notifications = await getCapturedFinanceNotifications();
    if (!notifications.length) {
      const payload = {
        trigger,
        scannedCount: 0,
        importedCount: 0,
        duplicateCount: 0,
        heldForReviewCount: 0,
        rejectedCount: 0,
        errorCount: 0,
        status: "success" as const,
        message: "No new SMS or bank notifications in the capture queue.",
      };
      const logEntry = trigger === "manual" ? await recordSmsSyncLog(payload) : createTransientSyncLog(payload);
      return {
        scannedCount: 0,
        importedCount: 0,
        duplicateCount: 0,
        heldForReviewCount: 0,
        rejectedCount: 0,
        errorCount: 0,
        logEntry,
      };
    }

    let scannedCount = 0;
    let importedCount = 0;
    let duplicateCount = 0;
    let heldForReviewCount = 0;
    let rejectedCount = 0;
    let errorCount = 0;
    const removable: string[] = [];

    for (const notification of notifications) {
      if (generation !== processingGeneration) break;
      if (!bypassEnabledGate && notification.postedAt < preferences.enabledAt) {
        continue;
      }

      scannedCount += 1;
      const sourceType = notification.packageName === "android.sms" ? "sms" : "notification";
      const composedRaw = composeNotificationText(notification.text, notification.title, sourceType);
      const inspection = inspectSmsMessage(
        notification.text,
        notification.title,
        {
          id: notification.id,
          postedAt: notification.postedAt,
          packageName: notification.packageName,
        },
        { sourceType, rules }
      );

      if (!inspection.accepted || !inspection.parsed) {
        rejectedCount += 1;
        await recordDiagnosticOnce(notification.id, trigger, {
          sender: notification.title || notification.packageName,
          packageName: notification.packageName,
          messageClass: inspection.messageClass,
          stage: inspection.stage === "passed" || inspection.stage === "review_required"
            ? "classification"
            : inspection.stage,
          reason: inspection.reason,
          rawText: composedRaw,
          postedAt: notification.postedAt,
        });
        // Remove unambiguous OTP / promotional / blocked noise from the active review queue
        if (
          inspection.messageClass === "otp" ||
          inspection.messageClass === "promotional" ||
          inspection.senderVerification.blocked
        ) {
          removable.push(notification.id);
        }
        continue;
      }

      const alert = inspection.parsed;
      if (alert.isDuplicate || inspection.stage === "duplicate") {
        duplicateCount += 1;
        removable.push(notification.id);
        continue;
      }

      if (!inspection.autoImportEligible) {
        heldForReviewCount += 1;
        await recordDiagnosticOnce(notification.id, trigger, {
          sender: notification.title || notification.packageName,
          packageName: notification.packageName,
          messageClass: inspection.messageClass,
          stage: inspection.senderVerification.trusted ? "extraction" : "sender_verification",
          reason: inspection.reason,
          rawText: composedRaw,
          postedAt: notification.postedAt,
        });
        continue;
      }

      const account = chooseAutomaticImportAccount(
        useFinanceStore.getState().accounts,
        notification,
        alert,
        preferences.defaultAccountId
      );
      if (!account) {
        heldForReviewCount += 1;
        await recordDiagnosticOnce(notification.id, trigger, {
          sender: notification.title || notification.packageName,
          packageName: notification.packageName,
          messageClass: inspection.messageClass,
          stage: "account_match",
          reason: "No unambiguous destination account matched. Held for manual selection.",
          rawText: composedRaw,
          postedAt: notification.postedAt,
        });
        continue;
      }

      // Cross-message self-transfer guard across owned accounts
      if (
        !alert.isSelfTransfer &&
        findMatchingCrossAccountPeer(alert, account, useFinanceStore.getState().transactions)
      ) {
        heldForReviewCount += 1;
        await recordDiagnosticOnce(notification.id, trigger, {
          sender: notification.title || notification.packageName,
          packageName: notification.packageName,
          messageClass: alert.messageClass,
          stage: "duplicate",
          reason: "Potential matching self-transfer leg detected on another owned account. Held for review.",
          rawText: composedRaw,
          postedAt: notification.postedAt,
        });
        continue;
      }

      // Voice + SMS Reconciliation guard: avoid double-counting when user already spoke this transaction
      const reconPrefs = await getReconciliationPreferences();
      const voiceMatch = matchIncomingSmsWithVoiceEntry(
        alert,
        account.id,
        useFinanceStore.getState().transactions,
        reconPrefs.windowMinutes
      );
      if (voiceMatch) {
        if (voiceMatch.status === "matched" && reconPrefs.autoMergeHighConfidence) {
          await mergeIncomingSmsIntoVoiceTransaction(voiceMatch.voiceTx.id, alert);
          duplicateCount += 1;
          removable.push(notification.id);
        } else {
          heldForReviewCount += 1;
          await recordDiagnosticOnce(notification.id, trigger, {
            sender: notification.title || notification.packageName,
            packageName: notification.packageName,
            messageClass: alert.messageClass,
            stage: "duplicate",
            reason: `Potential match with Voice entry ("${voiceMatch.voiceTx.merchant || voiceMatch.voiceTx.category}", score ${Math.round(voiceMatch.score * 100)}%). Review in Reconciliation.`,
            rawText: composedRaw,
            postedAt: notification.postedAt,
          });
        }
        continue;
      }

      if (generation !== processingGeneration) break;

      try {
        const result = await importParsedSMSAlert(alert, account.id);
        if (result.success) {
          removable.push(notification.id);
          if (result.isDuplicate) duplicateCount += 1;
          else importedCount += 1;
        } else {
          errorCount += 1;
        }
      } catch (err: any) {
        errorCount += 1;
        await recordDiagnosticOnce(notification.id, trigger, {
          sender: notification.title || notification.packageName,
          packageName: notification.packageName,
          messageClass: alert.messageClass,
          stage: "storage",
          reason: err?.message || "Failed while saving transaction to ledger.",
          rawText: composedRaw,
          postedAt: notification.postedAt,
        });
      }
    }

    if (removable.length) {
      await removeCapturedFinanceNotifications(removable);
      for (const removedId of removable) {
        for (const key of loggedDiagnosticKeys) {
          if (key.startsWith(`${removedId}|`)) loggedDiagnosticKeys.delete(key);
        }
      }
    }

    const status = errorCount > 0 && importedCount === 0
      ? "failed"
      : errorCount > 0 || heldForReviewCount > 0
        ? "partial"
        : "success";

    const logEntry = await recordSmsSyncLog({
      trigger,
      scannedCount,
      importedCount,
      duplicateCount,
      heldForReviewCount,
      rejectedCount,
      errorCount,
      status,
      message: `Scanned ${scannedCount}: imported ${importedCount}, skipped ${duplicateCount} dup(s), held ${heldForReviewCount} for review, filtered ${rejectedCount}.`,
    });

    return {
      scannedCount,
      importedCount,
      duplicateCount,
      heldForReviewCount,
      rejectedCount,
      errorCount,
      logEntry,
    };
  })().finally(() => {
    processing = null;
  });

  return processing;
}

/** Imports only new, verified, non-reversal notifications with an unambiguous destination. */
export async function processCapturedFinanceMessages(
  trigger: "auto" | "manual" | "background" = "auto"
): Promise<number> {
  const result = await runSyncPipeline(trigger, false);
  return result.importedCount;
}

/** Manual resynchronization trigger from SMS Tracker / Settings with complete diagnostics. */
export async function runManualSmsResync(): Promise<SmsManualResyncResult> {
  await getSmsAutoImportPreferences();
  // Respect user's auto-import gate unless explicitly enabled; if off, scan & classify without silent ledger writes.
  return runSyncPipeline("manual", false);
}
