import { Platform } from "react-native";
import { getPrivateStorageKey, getPrivateStorageUserId } from "./privateStorage";
import { readSecureLedger, writeSecureLedger } from "./secureLedgerStorage";
import {
  getNativeSenderRules,
  setNativeSenderRules,
} from "./financeNotificationCapture";

const SENDER_RULES_STORAGE_KEY = "financeos_sms_sender_rules_v2";
const SYNC_LOGS_STORAGE_KEY = "financeos_sms_sync_logs_v2";
const FAILED_DIAGNOSTICS_STORAGE_KEY = "financeos_sms_failed_diagnostics_v2";
const MAX_SYNC_LOGS = 120;
const MAX_FAILED_DIAGNOSTICS = 100;

function scopedRulesKey(baseKey: string): string {
  return getPrivateStorageKey(baseKey);
}

export type SenderTrustLevel =
  | "trusted_bank"
  | "payment_app"
  | "user_trusted"
  | "manual_sample"
  | "unverified"
  | "blocked";

export type SmsSenderVerification = {
  trusted: boolean;
  blocked: boolean;
  trustLevel: SenderTrustLevel;
  rawSender: string;
  normalizedSender: string;
  dltEntityCode?: string;
  institution?: string;
  matchedRule: string;
  reason: string;
};

export type SmsSenderRules = {
  trustedSenders: string[];
  blockedSenders: string[];
  requireVerifiedSenderForAutoSync: boolean;
  allowEmailAlertNotifications?: boolean;
  updatedAt: string;
};

export const EMAIL_ALERT_PACKAGES = new Set([
  "com.google.android.gm",
  "com.microsoft.office.outlook",
  "com.yahoo.mobile.client.android.mail",
  "com.samsung.android.email.provider",
]);

export type SmsSyncLogEntry = {
  id: string;
  timestamp: string;
  trigger: "auto" | "manual" | "background";
  scannedCount: number;
  importedCount: number;
  duplicateCount: number;
  heldForReviewCount: number;
  rejectedCount: number;
  errorCount: number;
  status: "success" | "partial" | "failed" | "skipped";
  message: string;
};

export type SmsFailedDiagnosticEntry = {
  id: string;
  timestamp: string;
  sender: string;
  packageName?: string;
  messageClass: string;
  stage: "sender_verification" | "classification" | "extraction" | "account_match" | "duplicate" | "storage";
  reason: string;
  snippet: string;
  rawText: string;
  postedAt?: number;
};

export type SmsSyncDiagnosticsSnapshot = {
  lastAttemptAt: string | null;
  lastSuccessfulSyncAt: string | null;
  logs: SmsSyncLogEntry[];
  failedMessages: SmsFailedDiagnosticEntry[];
};

const KNOWN_INSTITUTION_PATTERNS: Array<{ pattern: RegExp; institution: string; trustLevel: "trusted_bank" | "payment_app" }> = [
  { pattern: /\b(?:HDFC(?:BK|CC|LN|MF|ER)?|HDFC\s*BANK)\b/i, institution: "HDFC Bank", trustLevel: "trusted_bank" },
  { pattern: /\b(?:SBI(?:INB|CRD|UPI|YONO|MF|BANK|ATM)?|SBIPSG|STATE\s*BANK)\b/i, institution: "State Bank of India", trustLevel: "trusted_bank" },
  { pattern: /\b(?:ICICI(?:B|C|BK|BANK|PR|MF)?|ICICI\s*BANK)\b/i, institution: "ICICI Bank", trustLevel: "trusted_bank" },
  { pattern: /\b(?:AXIS(?:BK|CC|MF|FB)?|AXIS\s*BANK)\b/i, institution: "Axis Bank", trustLevel: "trusted_bank" },
  { pattern: /\b(?:KOTAK(?:B|C|BK|MB)?|KOTAK\s*(?:811|BANK|MAHINDRA)?)\b/i, institution: "Kotak Mahindra Bank", trustLevel: "trusted_bank" },
  { pattern: /\b(?:PNB(?:SMS|BK|CRD|OBC)?|PUNJAB\s*NATIONAL)\b/i, institution: "Punjab National Bank", trustLevel: "trusted_bank" },
  { pattern: /\b(?:BOB(?:SMS|TXN|CRD|MSG)?|BARODA|BOBCARD)\b/i, institution: "Bank of Baroda", trustLevel: "trusted_bank" },
  { pattern: /\b(?:CANBNK|CANARA)\b/i, institution: "Canara Bank", trustLevel: "trusted_bank" },
  { pattern: /\b(?:INDUS(?:B|IN)?|INDUSIND)\b/i, institution: "IndusInd Bank", trustLevel: "trusted_bank" },
  { pattern: /\b(?:IDFC(?:FB|BK|MF)?|IDFC\s*FIRST)\b/i, institution: "IDFC FIRST Bank", trustLevel: "trusted_bank" },
  { pattern: /\b(?:YESB(?:NK|K)?|YES\s*BANK)\b/i, institution: "Yes Bank", trustLevel: "trusted_bank" },
  { pattern: /\b(?:FEDB(?:NK|K)?|FEDERAL\s*BANK)\b/i, institution: "Federal Bank", trustLevel: "trusted_bank" },
  { pattern: /\b(?:UBOI|UNIONB(?:NK)?|UNION\s*BANK)\b/i, institution: "Union Bank of India", trustLevel: "trusted_bank" },
  { pattern: /\b(?:AUSMFB|AUBANK|AU\s*BANK)\b/i, institution: "AU Small Finance Bank", trustLevel: "trusted_bank" },
  { pattern: /\b(?:BANDHN|BANDHAN)\b/i, institution: "Bandhan Bank", trustLevel: "trusted_bank" },
  { pattern: /\b(?:RBLBNK|RBLCRD|RBL\s*BANK)\b/i, institution: "RBL Bank", trustLevel: "trusted_bank" },
  { pattern: /\b(?:DBSBNK|DBS\s*BANK|DIGIBK)\b/i, institution: "DBS Bank", trustLevel: "trusted_bank" },
  { pattern: /\b(?:SCBANK|STANCHART)\b/i, institution: "Standard Chartered", trustLevel: "trusted_bank" },
  { pattern: /\b(?:HSBCIN|HSBC)\b/i, institution: "HSBC", trustLevel: "trusted_bank" },
  { pattern: /\b(?:CITIBK|CITIBANK)\b/i, institution: "Citibank", trustLevel: "trusted_bank" },
  { pattern: /\b(?:AMEXIN|AMEX)\b/i, institution: "American Express", trustLevel: "trusted_bank" },
  { pattern: /\b(?:AIRBNK|AIRTEL)\b/i, institution: "Airtel Payments Bank", trustLevel: "trusted_bank" },
  { pattern: /\b(?:JIOBNK|JIOPAY)\b/i, institution: "Jio Payments Bank", trustLevel: "trusted_bank" },
  { pattern: /\b(?:IPPB|DOPBNK|POSTBK)\b/i, institution: "India Post Payments Bank", trustLevel: "trusted_bank" },
  { pattern: /\b(?:IOBCHN|INDBNK|MAHABK|UCOBNK|CSBBNK|KVBBNK|SIBSMS|TMBLBK)\b/i, institution: "Scheduled Commercial Bank", trustLevel: "trusted_bank" },
  { pattern: /\b(?:NPCI|UPI(?:ALT|BNK|PAY)?|BHIM)\b/i, institution: "NPCI / BHIM UPI", trustLevel: "payment_app" },
  { pattern: /\b(?:PAYTM(?:B|WP)?)\b/i, institution: "Paytm Payments Bank", trustLevel: "payment_app" },
  { pattern: /\b(?:PHONPE|PHONEPE)\b/i, institution: "PhonePe UPI", trustLevel: "payment_app" },
  { pattern: /\b(?:GPAY(?:IN)?|GOOGLE\s*PAY)\b/i, institution: "Google Pay", trustLevel: "payment_app" },
  { pattern: /\b(?:AMZPAY|AMAZON\s*PAY)\b/i, institution: "Amazon Pay", trustLevel: "payment_app" },
  { pattern: /\b(?:CRED(?:CL|PY)?)\b/i, institution: "CRED", trustLevel: "payment_app" },
  { pattern: /\b(?:ZERODH|GROWWS|KFINMT|CAMS|BSESTM|NSEIND|CDSLTX|NSDLTX|MFCENT)\b/i, institution: "Investment & MF Institution", trustLevel: "trusted_bank" },
];

export const APPROVED_FINANCE_PACKAGES: Record<string, string> = {
  "com.google.android.apps.nbu.paisa.user": "Google Pay",
  "com.phonepe.app": "PhonePe",
  "net.one97.paytm": "Paytm",
  "in.org.npci.upiapp": "BHIM UPI",
  "com.dreamplug.androidapp": "CRED",
  "in.amazon.mShop.android.shopping": "Amazon Pay",
  "com.snapwork.hdfc": "HDFC Bank",
  "com.hdfc.payzapp": "HDFC PayZapp",
  "com.sbi.lotusintouch": "SBI YONO",
  "com.csam.icici.bank.imobile": "ICICI iMobile",
  "com.axis.mobile": "Axis Mobile",
  "com.msf.kbank.mobile": "Kotak Mobile Banking",
  "com.whatsapp": "WhatsApp Banking",
  "com.google.android.apps.messaging": "Google Messages",
  "com.samsung.android.messaging": "Samsung Messages",
  "android.sms": "Device SMS",
  "com.google.android.gm": "Gmail Bank Alerts",
  "com.microsoft.office.outlook": "Outlook Bank Alerts",
  "com.yahoo.mobile.client.android.mail": "Yahoo Mail Bank Alerts",
  "com.samsung.android.email.provider": "Samsung Email Bank Alerts",
};

const DEFAULT_RULES: SmsSenderRules = {
  trustedSenders: [],
  blockedSenders: [],
  requireVerifiedSenderForAutoSync: true,
  allowEmailAlertNotifications: false,
  updatedAt: new Date(0).toISOString(),
};

let rulesCache: SmsSenderRules | null = null;
let rulesCacheUserId: string | null | undefined = undefined;
const ruleListeners = new Set<(rules: SmsSenderRules) => void>();

export function resetCachedSmsSenderRules(): void {
  rulesCache = null;
  rulesCacheUserId = undefined;
}

export function normalizeSenderIdentifier(sender: string): string {
  const trimmed = (sender || "").trim().toUpperCase();
  if (!trimmed) return "";
  // Indian TRAI DLT header format: XY-SENDER or XY-SENDER-S/T/P/G
  const dltMatch = trimmed.match(/^[A-Z]{2}-([A-Z0-9]{3,11})(?:-[STPG])?$/);
  if (dltMatch?.[1]) return dltMatch[1];
  // International or compact alphanumeric sender
  return trimmed.replace(/[\s\-_]+/g, "");
}

export function extractDltHeaderEntity(sender: string): string | undefined {
  const trimmed = (sender || "").trim().toUpperCase();
  const dltMatch = trimmed.match(/^[A-Z]{2}-([A-Z0-9]{3,11})(?:-[STPG])?$/);
  return dltMatch?.[1];
}

function matchesRuleToken(sender: string, normalized: string, token: string): boolean {
  const clean = token.trim().toUpperCase();
  if (!clean) return false;
  const normalizedToken = normalizeSenderIdentifier(clean);
  return (
    sender.trim().toUpperCase() === clean ||
    normalized === normalizedToken ||
    (normalizedToken.length >= 4 && normalized.includes(normalizedToken))
  );
}

export function verifySmsSender(
  sender: string,
  options?: {
    packageName?: string;
    rules?: SmsSenderRules;
    sourceType?: "sms" | "notification" | "manual_paste" | "clipboard";
    bodyHint?: string;
  }
): SmsSenderVerification {
  const rawSender = (sender || "").trim();
  const normalized = normalizeSenderIdentifier(rawSender);
  const dltEntityCode = extractDltHeaderEntity(rawSender);
  const activeUserId = getPrivateStorageUserId();
  const effectiveRules =
    options?.rules ??
    (rulesCache && rulesCacheUserId === activeUserId ? rulesCache : DEFAULT_RULES);
  const rules = effectiveRules;
  const packageName = options?.packageName;
  const isEmailAppPackage = Boolean(packageName && EMAIL_ALERT_PACKAGES.has(packageName));

  if (rules.blockedSenders.some((entry) => matchesRuleToken(rawSender, normalized, entry))) {
    return {
      trusted: false,
      blocked: true,
      trustLevel: "blocked",
      rawSender,
      normalizedSender: normalized,
      dltEntityCode,
      matchedRule: "user_blocked_rule",
      reason: `Sender "${rawSender || "Unknown"}" is blocked by your sender rules.`,
    };
  }

  if (isEmailAppPackage && rules.allowEmailAlertNotifications !== true) {
    return {
      trusted: false,
      blocked: false,
      trustLevel: "unverified",
      rawSender,
      normalizedSender: normalized,
      dltEntityCode,
      matchedRule: "email_capture_disabled",
      reason: "Email bank-alert capture is off in Sender Rules.",
    };
  }

  if (rules.trustedSenders.some((entry) => matchesRuleToken(rawSender, normalized, entry))) {
    return {
      trusted: true,
      blocked: false,
      trustLevel: "user_trusted",
      rawSender,
      normalizedSender: normalized,
      dltEntityCode,
      matchedRule: "user_trusted_rule",
      reason: `Matched custom trusted sender "${rawSender}".`,
    };
  }

  const hintText = isEmailAppPackage && options?.bodyHint ? `${rawSender} ${options.bodyHint}` : rawSender;
  const normalizedHint = normalizeSenderIdentifier(hintText);
  for (const entry of KNOWN_INSTITUTION_PATTERNS) {
    if (
      entry.pattern.test(rawSender) ||
      entry.pattern.test(normalized) ||
      (isEmailAppPackage && (entry.pattern.test(hintText) || entry.pattern.test(normalizedHint)))
    ) {
      return {
        trusted: true,
        blocked: false,
        trustLevel: entry.trustLevel,
        rawSender,
        normalizedSender: normalized,
        dltEntityCode,
        institution: entry.institution,
        matchedRule: isEmailAppPackage
          ? `email_institution:${entry.institution}`
          : `known_institution:${entry.institution}`,
        reason: isEmailAppPackage
          ? `Verified ${entry.institution} email transaction alert (${rawSender || normalized}).`
          : `Verified ${entry.institution} sender ID (${rawSender || normalized}).`,
      };
    }
  }

  if (
    packageName &&
    packageName !== "android.sms" &&
    !isEmailAppPackage &&
    APPROVED_FINANCE_PACKAGES[packageName]
  ) {
    const appLabel = APPROVED_FINANCE_PACKAGES[packageName];
    return {
      trusted: true,
      blocked: false,
      trustLevel: "payment_app",
      rawSender,
      normalizedSender: normalized,
      dltEntityCode,
      institution: appLabel,
      matchedRule: `approved_package:${packageName}`,
      reason: `Notification captured from approved finance app (${appLabel}).`,
    };
  }

  if (
    options?.sourceType === "manual_paste" ||
    options?.sourceType === "clipboard" ||
    rawSender === "BANK_ALERT" ||
    rawSender === "UPI_ALERT"
  ) {
    return {
      trusted: false,
      blocked: false,
      trustLevel: "manual_sample",
      rawSender: rawSender || "BANK_ALERT",
      normalizedSender: normalized || "BANKALERT",
      dltEntityCode,
      matchedRule: "manual_submission",
      reason: "Submitted manually without a live carrier sender ID.",
    };
  }

  // Personal 10-digit mobile numbers (+91...) should NEVER auto-verify as a bank unless user trusted them.
  const isPersonalMobile = /^(?:\+?91)?[6-9]\d{9}$/.test(normalized) || /^\+?\d{10,13}$/.test(normalized);
  if (isPersonalMobile) {
    return {
      trusted: false,
      blocked: false,
      trustLevel: "unverified",
      rawSender,
      normalizedSender: normalized,
      matchedRule: "personal_number_untrusted",
      reason: `Phone number "${rawSender}" is not a verified bank sender ID.`,
    };
  }

  return {
    trusted: false,
    blocked: false,
    trustLevel: "unverified",
    rawSender,
    normalizedSender: normalized,
    dltEntityCode,
    matchedRule: "unrecognized_sender",
    reason: rawSender
      ? `Sender "${rawSender}" is not in the known financial institution registry.`
      : "No sender ID provided.",
  };
}

export async function syncSenderRulesToNative(rules: SmsSenderRules): Promise<void> {
  if (Platform.OS !== "android") return;
  try {
    await setNativeSenderRules(
      rules.trustedSenders,
      rules.blockedSenders,
      rules.requireVerifiedSenderForAutoSync,
      Boolean(rules.allowEmailAlertNotifications)
    );
  } catch {
    // Non-fatal in Jest / unsupported builds
  }
}

export async function getSmsSenderRules(): Promise<SmsSenderRules> {
  const activeUserId = getPrivateStorageUserId();
  const scopedKey = scopedRulesKey(SENDER_RULES_STORAGE_KEY);
  try {
    let { data } = await readSecureLedger<Partial<SmsSenderRules>>(scopedKey);
    if (!data && activeUserId === null) {
      const legacy = await readSecureLedger<Partial<SmsSenderRules>>(SENDER_RULES_STORAGE_KEY);
      data = legacy.data;
    }
    if (data) {
      const normalized: SmsSenderRules = {
        trustedSenders: Array.isArray(data.trustedSenders)
          ? data.trustedSenders.map((v) => String(v).trim()).filter(Boolean)
          : [],
        blockedSenders: Array.isArray(data.blockedSenders)
          ? data.blockedSenders.map((v) => String(v).trim()).filter(Boolean)
          : [],
        requireVerifiedSenderForAutoSync: data.requireVerifiedSenderForAutoSync !== false,
        allowEmailAlertNotifications: data.allowEmailAlertNotifications === true,
        updatedAt: typeof data.updatedAt === "string" ? data.updatedAt : new Date().toISOString(),
      };
      rulesCache = normalized;
      rulesCacheUserId = activeUserId;
      return normalized;
    }

    // Hydrate from native prefs if JS rules don't exist yet on Android
    const native = await getNativeSenderRules();
    if (native) {
      const hydrated: SmsSenderRules = {
        trustedSenders: native.trustedSenders,
        blockedSenders: native.blockedSenders,
        requireVerifiedSenderForAutoSync: native.strictVerification,
        allowEmailAlertNotifications: native.allowEmailAlerts === true,
        updatedAt: new Date().toISOString(),
      };
      rulesCache = hydrated;
      rulesCacheUserId = activeUserId;
      await writeSecureLedger(scopedKey, hydrated);
      return hydrated;
    }
  } catch {
    // Fall through to defaults safely
  }

  rulesCache = { ...DEFAULT_RULES, updatedAt: new Date().toISOString() };
  rulesCacheUserId = activeUserId;
  return rulesCache;
}

export function getCachedSmsSenderRules(): SmsSenderRules {
  return rulesCache && rulesCacheUserId === getPrivateStorageUserId()
    ? rulesCache
    : DEFAULT_RULES;
}

export async function saveSmsSenderRules(
  updates: Partial<
    Pick<
      SmsSenderRules,
      | "trustedSenders"
      | "blockedSenders"
      | "requireVerifiedSenderForAutoSync"
      | "allowEmailAlertNotifications"
    >
  >
): Promise<SmsSenderRules> {
  const current = await getSmsSenderRules();
  const dedupeList = (list: string[]) =>
    Array.from(new Set(list.map((item) => item.trim().toUpperCase()).filter(Boolean)));

  const trustedSenders = updates.trustedSenders !== undefined
    ? dedupeList(updates.trustedSenders)
    : current.trustedSenders;
  const blockedSenders = updates.blockedSenders !== undefined
    ? dedupeList(updates.blockedSenders)
    : current.blockedSenders;

  const next: SmsSenderRules = {
    trustedSenders: trustedSenders.filter((entry) => !blockedSenders.includes(entry)),
    blockedSenders,
    requireVerifiedSenderForAutoSync:
      updates.requireVerifiedSenderForAutoSync ?? current.requireVerifiedSenderForAutoSync,
    allowEmailAlertNotifications:
      updates.allowEmailAlertNotifications ?? (current.allowEmailAlertNotifications === true),
    updatedAt: new Date().toISOString(),
  };

  rulesCache = next;
  rulesCacheUserId = getPrivateStorageUserId();
  await writeSecureLedger(scopedRulesKey(SENDER_RULES_STORAGE_KEY), next);
  await syncSenderRulesToNative(next);
  ruleListeners.forEach((listener) => listener(next));
  return next;
}

export async function addTrustedSmsSender(sender: string): Promise<SmsSenderRules> {
  const clean = sender.trim().toUpperCase();
  if (!clean) throw new Error("Enter a valid sender ID or bank code.");
  const current = await getSmsSenderRules();
  return saveSmsSenderRules({
    trustedSenders: [...current.trustedSenders, clean],
    blockedSenders: current.blockedSenders.filter((entry) => entry.toUpperCase() !== clean),
  });
}

export async function removeTrustedSmsSender(sender: string): Promise<SmsSenderRules> {
  const clean = sender.trim().toUpperCase();
  const current = await getSmsSenderRules();
  return saveSmsSenderRules({
    trustedSenders: current.trustedSenders.filter((entry) => entry.toUpperCase() !== clean),
  });
}

export async function addBlockedSmsSender(sender: string): Promise<SmsSenderRules> {
  const clean = sender.trim().toUpperCase();
  if (!clean) throw new Error("Enter a valid sender ID to block.");
  const current = await getSmsSenderRules();
  return saveSmsSenderRules({
    blockedSenders: [...current.blockedSenders, clean],
    trustedSenders: current.trustedSenders.filter((entry) => entry.toUpperCase() !== clean),
  });
}

export async function removeBlockedSmsSender(sender: string): Promise<SmsSenderRules> {
  const clean = sender.trim().toUpperCase();
  const current = await getSmsSenderRules();
  return saveSmsSenderRules({
    blockedSenders: current.blockedSenders.filter((entry) => entry.toUpperCase() !== clean),
  });
}

export function subscribeToSmsSenderRules(listener: (rules: SmsSenderRules) => void): () => void {
  ruleListeners.add(listener);
  return () => ruleListeners.delete(listener);
}

export async function getSmsSyncDiagnosticsSnapshot(): Promise<SmsSyncDiagnosticsSnapshot> {
  const logsKey = scopedRulesKey(SYNC_LOGS_STORAGE_KEY);
  const failedKey = scopedRulesKey(FAILED_DIAGNOSTICS_STORAGE_KEY);
  const isLocal = getPrivateStorageUserId() === null;
  try {
    const [logsRes, failedRes] = await Promise.all([
      readSecureLedger<SmsSyncLogEntry[]>(logsKey),
      readSecureLedger<SmsFailedDiagnosticEntry[]>(failedKey),
    ]);
    let rawLogs = logsRes.data;
    if (!Array.isArray(rawLogs) && isLocal) {
      rawLogs = (await readSecureLedger<SmsSyncLogEntry[]>(SYNC_LOGS_STORAGE_KEY)).data;
    }
    let rawFailed = failedRes.data;
    if (!Array.isArray(rawFailed) && isLocal) {
      rawFailed = (await readSecureLedger<SmsFailedDiagnosticEntry[]>(FAILED_DIAGNOSTICS_STORAGE_KEY)).data;
    }
    const logs = Array.isArray(rawLogs) ? rawLogs : [];
    const failedMessages = Array.isArray(rawFailed) ? rawFailed : [];
    const lastAttemptAt = logs[0]?.timestamp ?? null;
    const lastSuccess = logs.find((entry) => entry.status === "success" || entry.status === "partial");
    return {
      lastAttemptAt,
      lastSuccessfulSyncAt: lastSuccess?.timestamp ?? null,
      logs,
      failedMessages,
    };
  } catch {
    return {
      lastAttemptAt: null,
      lastSuccessfulSyncAt: null,
      logs: [],
      failedMessages: [],
    };
  }
}

export async function recordSmsSyncLog(entry: Omit<SmsSyncLogEntry, "id" | "timestamp">): Promise<SmsSyncLogEntry> {
  const item: SmsSyncLogEntry = {
    ...entry,
    id: `sms-log-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    timestamp: new Date().toISOString(),
  };
  try {
    const logsKey = scopedRulesKey(SYNC_LOGS_STORAGE_KEY);
    let current: SmsSyncLogEntry[] = [];
    try {
      const { data } = await readSecureLedger<SmsSyncLogEntry[]>(logsKey);
      if (Array.isArray(data)) current = data;
    } catch {
      current = [];
    }
    const top = current[0];
    const isUnchangedIdleHeartbeat =
      item.trigger !== "manual" &&
      item.importedCount === 0 &&
      item.duplicateCount === 0 &&
      item.errorCount === 0 &&
      top &&
      top.trigger === item.trigger &&
      top.status === item.status &&
      top.scannedCount === item.scannedCount &&
      top.heldForReviewCount === item.heldForReviewCount &&
      top.rejectedCount === item.rejectedCount &&
      top.message === item.message;
    const next = isUnchangedIdleHeartbeat
      ? [{ ...top, timestamp: item.timestamp }, ...current.slice(1)]
      : [item, ...current].slice(0, MAX_SYNC_LOGS);
    await writeSecureLedger(logsKey, next);
  } catch {
    // Diagnostics failure must not break ledger writes.
  }
  return item;
}

export async function recordFailedSmsDiagnostic(
  entry: Omit<SmsFailedDiagnosticEntry, "id" | "timestamp" | "snippet">
): Promise<void> {
  try {
    const failedKey = scopedRulesKey(FAILED_DIAGNOSTICS_STORAGE_KEY);
    const cleanText = entry.rawText.replace(/\s+/g, " ").trim();
    const snippet = cleanText.length > 140 ? `${cleanText.slice(0, 140)}…` : cleanText;
    const item: SmsFailedDiagnosticEntry = {
      ...entry,
      id: `sms-fail-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      timestamp: new Date().toISOString(),
      snippet,
    };
    let current: SmsFailedDiagnosticEntry[] = [];
    try {
      const { data } = await readSecureLedger<SmsFailedDiagnosticEntry[]>(failedKey);
      if (Array.isArray(data)) current = data;
    } catch {
      current = [];
    }
    // Avoid recording the exact same failed snippet repeatedly back-to-back
    const deduped = current.filter(
      (existing) => !(existing.sender === item.sender && existing.snippet === item.snippet && existing.stage === item.stage)
    );
    const next = [item, ...deduped].slice(0, MAX_FAILED_DIAGNOSTICS);
    await writeSecureLedger(failedKey, next);
  } catch {
    // Non-fatal
  }
}

export async function clearSmsSyncDiagnostics(): Promise<void> {
  await writeSecureLedger(scopedRulesKey(SYNC_LOGS_STORAGE_KEY), []);
  await writeSecureLedger(scopedRulesKey(FAILED_DIAGNOSTICS_STORAGE_KEY), []);
  if (getPrivateStorageUserId() === null) {
    await writeSecureLedger(SYNC_LOGS_STORAGE_KEY, []);
    await writeSecureLedger(FAILED_DIAGNOSTICS_STORAGE_KEY, []);
  }
}
