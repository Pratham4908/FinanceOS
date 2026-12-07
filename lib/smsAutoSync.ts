import AsyncStorage from "@react-native-async-storage/async-storage";
import { Account } from "./types";
import {
  CapturedFinanceNotification,
  getCapturedFinanceNotifications,
  removeCapturedFinanceNotifications,
} from "./financeNotificationCapture";
import { importParsedSMSAlert, ParsedSMSAlert, parseFinancialSMS } from "./smsTracker";
import { useFinanceStore } from "./store";

const PREFERENCES_KEY = "financeos_sms_auto_import_v1";

export type SmsAutoImportPreferences = {
  enabled: boolean;
  enabledAt: number;
  defaultAccountId: string | null;
  userSetEnabled: boolean;
};

let processing: Promise<number> | null = null;
let processingGeneration = 0;
const preferenceListeners = new Set<(preferences: SmsAutoImportPreferences) => void>();

async function savePreferences(value: SmsAutoImportPreferences) {
  await AsyncStorage.setItem(PREFERENCES_KEY, JSON.stringify(value));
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
  try {
    const raw = await AsyncStorage.getItem(PREFERENCES_KEY);
    if (!raw) {
      // Automatic ledger writes are opt-in. Captured items stay available for review.
      const defaults: SmsAutoImportPreferences = {
        enabled: false,
        enabledAt: Date.now(),
        defaultAccountId: null,
        userSetEnabled: false,
      };
      await AsyncStorage.setItem(PREFERENCES_KEY, JSON.stringify(defaults));
      return defaults;
    }

    const parsed = JSON.parse(raw) as Partial<SmsAutoImportPreferences>;
    const userSetEnabled = parsed.userSetEnabled === true;
    const normalized: SmsAutoImportPreferences = {
      // Prior versions defaulted this on without an explicit opt-in. Migrate that
      // implicit default to off so old installs do not keep writing false matches.
      enabled: userSetEnabled && parsed.enabled === true,
      enabledAt: Number.isFinite(parsed.enabledAt) ? Number(parsed.enabledAt) : Date.now(),
      defaultAccountId: typeof parsed.defaultAccountId === "string" ? parsed.defaultAccountId : null,
      userSetEnabled,
    };
    if (parsed.userSetEnabled !== true) {
      await AsyncStorage.setItem(PREFERENCES_KEY, JSON.stringify(normalized));
      return normalized;
    }
    return normalized;
  } catch {
    // Fail closed if preferences cannot be read or saved.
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
  const bankKey = knownBankKey(parsedAlert.bankName) ?? knownBankKey(notification.title);
  if (parsedAlert.matchedAccountId) {
    const parsedAccount = accounts.find((account) => account.id === parsedAlert.matchedAccountId);
    if (parsedAccount) {
      const accountBankKey = knownBankKey(parsedAccount.institution) ?? knownBankKey(parsedAccount.name);
      if (!bankKey || bankKey === accountBankKey) return parsedAccount;
    }
  }

  const accountTail = parsedAlert.accountTail ?? notification.text.match(
    /(?:a\/c|card|acct|acc|account)(?:\s*(?:no\.?|ending)?\s*[\*Xx]*(\d{3,4}))/i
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
    // A known issuer that does not match any saved account must not be sent to
    // an unrelated fallback account.
    return null;
  }

  const selectedDefault = accounts.find((account) => account.id === defaultAccountId);
  if (selectedDefault) return selectedDefault;
  return null;
}

/** Imports only new, clearly parsed notifications with an unambiguous destination. */
export async function processCapturedFinanceMessages(): Promise<number> {
  if (processing) return processing;

  const generation = processingGeneration;
  processing = (async () => {
    const preferences = await getSmsAutoImportPreferences();
    if (!preferences.enabled) return 0;

    const notifications = await getCapturedFinanceNotifications();
    if (!notifications.length) return 0;

    let imported = 0;
    const store = useFinanceStore.getState();
    const removable: string[] = [];

    for (const notification of notifications) {
      if (generation !== processingGeneration) break;
      if (notification.postedAt < preferences.enabledAt) continue;

      const alert = parseFinancialSMS(notification.text, notification.title, {
        id: notification.id,
        postedAt: notification.postedAt,
      });
      if (!alert) continue;

      const account = chooseAutomaticImportAccount(
        store.accounts,
        notification,
        alert,
        preferences.defaultAccountId
      );
      if (!account) continue;
      if (generation !== processingGeneration) break;

      try {
        const result = await importParsedSMSAlert(alert, account.id);
        if (result.success) {
          removable.push(notification.id);
          if (!result.isDuplicate) imported += 1;
        }
      } catch {
        // Keep any item that could not be safely imported for manual review.
      }
    }

    if (removable.length) {
      await removeCapturedFinanceNotifications(removable);
    }
    return imported;
  })().finally(() => {
    processing = null;
  });

  return processing;
}
