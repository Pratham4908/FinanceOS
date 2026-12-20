import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";
import { setAppLockEnabled } from "./appLock";
import { clearNativeCapturedFinanceData } from "./financeNotificationCapture";
import { wipeLegacyAdvisorConfig } from "./advisorConfig";
import {
  clearAllSecureLedgerKeys,
  hmacSha256,
  readSecureLedger,
  sha256Bytes,
  writeSecureLedger,
} from "./secureLedgerStorage";
import { resetCachedSmsSenderRules } from "./smsSenderRules";
import { useFinanceStore } from "./store";
import { supabase } from "./supabase";
import { clearPendingBackgroundVoiceUtterances } from "./voiceSchedule";

const PIN_RECORD_KEY = "financeos_app_pin_hash_v1";
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_DURATIONS_MS = [30_000, 120_000, 600_000];

export type StoredPinRecord = {
  version?: 1 | 2;
  saltHex: string;
  hashHex: string;
  failedAttempts: number;
  lockoutCount?: number;
  lockedUntil: number;
  updatedAt: string;
};

let verifyPinMutex: Promise<unknown> = Promise.resolve();

function bytesToHex(bytes: Uint8Array): string {
  let out = "";
  for (let i = 0; i < bytes.length; i++) {
    out += bytes[i].toString(16).padStart(2, "0");
  }
  return out;
}

function constantTimeStringEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function randomSaltHex(): Promise<string> {
  if (typeof globalThis.crypto?.getRandomValues === "function") {
    const buf = new Uint8Array(16);
    globalThis.crypto.getRandomValues(buf);
    return bytesToHex(buf);
  }
  try {
    const ExpoCrypto = require("expo-crypto");
    if (typeof ExpoCrypto.getRandomBytesAsync === "function") {
      return bytesToHex(new Uint8Array(await ExpoCrypto.getRandomBytesAsync(16)));
    }
  } catch {
    // fallback handled below
  }
  throw new Error("Cryptographic random generator unavailable for PIN creation.");
}

const PBKDF2_ITERATIONS = 10_000;

function pbkdf2Sha256SingleBlock(password: Uint8Array, salt: Uint8Array, iterations: number): Uint8Array {
  const block = new Uint8Array(salt.length + 4);
  block.set(salt, 0);
  block[salt.length + 3] = 1;
  let u = hmacSha256(password, block);
  const result = new Uint8Array(u);
  for (let i = 1; i < iterations; i++) {
    u = hmacSha256(password, u);
    for (let j = 0; j < 32; j++) {
      result[j] ^= u[j];
    }
  }
  return result;
}

function hashPinLegacyV1(pin: string, saltHex: string): string {
  const utf8 = new TextEncoder().encode(`financeos-pin-v1:${saltHex}:${pin}`);
  let digest = sha256Bytes(utf8);
  for (let i = 0; i < 1024; i++) {
    digest = sha256Bytes(digest);
  }
  return bytesToHex(digest);
}

function hashPinWithSalt(pin: string, saltHex: string): string {
  const encoder = new TextEncoder();
  const password = encoder.encode(`financeos-pin-v2:${pin}`);
  const salt = encoder.encode(saltHex);
  return bytesToHex(pbkdf2Sha256SingleBlock(password, salt, PBKDF2_ITERATIONS));
}

async function readPinRecord(): Promise<StoredPinRecord | null> {
  try {
    if (Platform.OS !== "web") {
      const SecureStore = require("expo-secure-store");
      if (typeof SecureStore.getItemAsync === "function") {
        const raw = await SecureStore.getItemAsync(PIN_RECORD_KEY);
        if (raw) return JSON.parse(raw) as StoredPinRecord;
      }
    }
    const { data } = await readSecureLedger<StoredPinRecord>(PIN_RECORD_KEY);
    return data ?? null;
  } catch {
    return null;
  }
}

async function writePinRecord(record: StoredPinRecord | null): Promise<void> {
  if (Platform.OS !== "web") {
    const SecureStore = require("expo-secure-store");
    if (record === null && typeof SecureStore.deleteItemAsync === "function") {
      await SecureStore.deleteItemAsync(PIN_RECORD_KEY);
    } else if (record !== null && typeof SecureStore.setItemAsync === "function") {
      await SecureStore.setItemAsync(PIN_RECORD_KEY, JSON.stringify(record), {
        keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
      });
    }
  }
  if (record === null) {
    await AsyncStorage.removeItem(PIN_RECORD_KEY);
  } else {
    await writeSecureLedger(PIN_RECORD_KEY, record);
  }
}

export async function hasAppPin(): Promise<boolean> {
  const rec = await readPinRecord();
  return Boolean(rec?.hashHex && rec?.saltHex);
}

export async function setAppPin(pin: string): Promise<void> {
  const clean = (pin || "").trim();
  if (!/^\d{4,8}$/.test(clean)) {
    throw new Error("PIN must be 4 to 8 digits.");
  }
  const saltHex = await randomSaltHex();
  const hashHex = hashPinWithSalt(clean, saltHex);
  await writePinRecord({
    version: 2,
    saltHex,
    hashHex,
    failedAttempts: 0,
    lockoutCount: 0,
    lockedUntil: 0,
    updatedAt: new Date().toISOString(),
  });
}

export async function verifyAppPin(
  pin: string,
  nowMs = Date.now()
): Promise<{ valid: boolean; lockedRemainingSeconds: number; message: string }> {
  const run = async (): Promise<{ valid: boolean; lockedRemainingSeconds: number; message: string }> => {
    const rec = await readPinRecord();
    if (!rec) {
      return { valid: false, lockedRemainingSeconds: 0, message: "No PIN configured." };
    }

    if (rec.lockedUntil > nowMs) {
      const remaining = Math.ceil((rec.lockedUntil - nowMs) / 1000);
      return {
        valid: false,
        lockedRemainingSeconds: remaining,
        message: `Too many wrong attempts. Try again in ${remaining}s.`,
      };
    }

    const cleanPin = (pin || "").trim();
    const isV2 = rec.version === 2;
    const candidateHash = isV2
      ? hashPinWithSalt(cleanPin, rec.saltHex)
      : hashPinLegacyV1(cleanPin, rec.saltHex);

    if (constantTimeStringEqual(candidateHash, rec.hashHex)) {
      // Transparently upgrade legacy SHA-256 PIN hashes to PBKDF2-HMAC-SHA256 on successful verify
      const nextSalt = isV2 ? rec.saltHex : await randomSaltHex();
      const nextHash = isV2 ? rec.hashHex : hashPinWithSalt(cleanPin, nextSalt);
      await writePinRecord({
        version: 2,
        saltHex: nextSalt,
        hashHex: nextHash,
        failedAttempts: 0,
        lockoutCount: 0,
        lockedUntil: 0,
        updatedAt: new Date().toISOString(),
      });
      return { valid: true, lockedRemainingSeconds: 0, message: "Unlocked." };
    }

    const nextFailures = (rec.failedAttempts || 0) + 1;
    const shouldLock = nextFailures >= MAX_FAILED_ATTEMPTS;
    const prevLockoutCount = Number.isFinite(rec.lockoutCount) ? Number(rec.lockoutCount) : 0;
    const nextLockoutCount = shouldLock ? prevLockoutCount + 1 : prevLockoutCount;
    const lockoutMs = shouldLock
      ? LOCKOUT_DURATIONS_MS[Math.min(Math.max(nextLockoutCount - 1, 0), LOCKOUT_DURATIONS_MS.length - 1)]
      : 0;
    const lockoutSeconds = Math.ceil(lockoutMs / 1000);

    await writePinRecord({
      ...rec,
      failedAttempts: shouldLock ? 0 : nextFailures,
      lockoutCount: nextLockoutCount,
      lockedUntil: shouldLock ? nowMs + lockoutMs : 0,
    });

    return {
      valid: false,
      lockedRemainingSeconds: shouldLock ? lockoutSeconds : 0,
      message: shouldLock
        ? `Too many wrong PIN attempts. Locked for ${lockoutSeconds} seconds.`
        : `Incorrect PIN (${MAX_FAILED_ATTEMPTS - nextFailures} attempts remaining).`,
    };
  };

  const task = verifyPinMutex.then(run, run);
  verifyPinMutex = task.catch(() => undefined);
  return task;
}

export async function clearAppPin(): Promise<void> {
  await writePinRecord(null);
}

async function wipeLocalFileVaultDirectories(): Promise<void> {
  if (Platform.OS === "web") return;
  try {
    const LegacyFS = require("expo-file-system/legacy");
    const docDir = LegacyFS?.documentDirectory;
    if (typeof docDir === "string" && docDir.length > 0 && typeof LegacyFS?.deleteAsync === "function") {
      for (const folder of ["vault", "receipts"]) {
        const target = `${docDir.replace(/\/$/, "")}/${folder}`;
        await LegacyFS.deleteAsync(target, { idempotent: true }).catch(() => undefined);
      }
    }
  } catch {
    // ignore if expo-file-system/legacy is unavailable
  }
  try {
    const ModernFS = require("expo-file-system");
    const docPath = ModernFS?.Paths?.document;
    const Directory = ModernFS?.Directory;
    if (docPath && typeof Directory === "function") {
      for (const folder of ["vault", "receipts"]) {
        const dir = new Directory(docPath, folder);
        if (dir?.exists && typeof dir.delete === "function") {
          dir.delete();
        }
      }
    }
  } catch {
    // ignore if modern FileSystem API is unavailable
  }
}

function wipeWebStoragePrefixes(): void {
  if (typeof window === "undefined") return;
  try {
    const storage = window.localStorage;
    if (!storage) return;
    const toRemove: string[] = [];
    for (let i = 0; i < storage.length; i += 1) {
      const k = storage.key(i);
      if (
        k &&
        (k.startsWith("financeos") ||
          k.startsWith("@financeos") ||
          k.startsWith("finance-os") ||
          k.startsWith("sb-"))
      ) {
        toRemove.push(k);
      }
    }
    for (const k of toRemove) {
      storage.removeItem(k);
    }
  } catch {
    // ignore private browsing restrictions
  }
}

export async function deleteAccountAndWipeLocalData(): Promise<{ cloudDeleted: boolean; message: string }> {
  let cloudDeleted = false;
  if (supabase) {
    let { data: sessionData } = await supabase.auth.getSession();
    const expiresAtMs = sessionData?.session?.expires_at ? sessionData.session.expires_at * 1000 : 0;
    if (sessionData?.session && expiresAtMs > 0 && expiresAtMs - Date.now() < 60_000) {
      const refreshed = await supabase.auth.refreshSession().catch(() => null);
      if (refreshed?.data?.session) {
        sessionData = { session: refreshed.data.session };
      }
    }
    if (sessionData?.session?.access_token) {
      const { data, error } = await supabase.functions.invoke("delete-account");
      if (error || data?.ok !== true) {
        throw new Error(
          error?.message || data?.error || "Could not complete cloud account deletion. Local data was preserved."
        );
      }
      cloudDeleted = true;
    }
    try {
      await supabase.auth.signOut();
    } catch {
      // ignore if user row already removed
    }
  }

  useFinanceStore.getState().clearUserData();
  await setAppLockEnabled(false).catch(() => undefined);
  await clearAppPin();
  await wipeLegacyAdvisorConfig();
  await clearNativeCapturedFinanceData().catch(() => false);
  await clearPendingBackgroundVoiceUtterances().catch(() => false);
  resetCachedSmsSenderRules();
  await clearAllSecureLedgerKeys().catch(() => undefined);
  await wipeLocalFileVaultDirectories();
  wipeWebStoragePrefixes();

  const keys = await AsyncStorage.getAllKeys();
  const appKeys = keys.filter(
    (k) =>
      k.startsWith("financeos") ||
      k.startsWith("@financeos") ||
      k.startsWith("finance-os") ||
      k.startsWith("sb-")
  );
  if (appKeys.length) {
    await AsyncStorage.multiRemove(appKeys);
  }

  return {
    cloudDeleted,
    message: cloudDeleted
      ? "Your Supabase account and cloud financial records were permanently deleted, and this device was cleared."
      : "Local FinanceOS data on this device was permanently wiped.",
  };
}

export const FINANCEOS_PRIVACY_POLICY_SUMMARY = [
  "1. Local-First Encrypted Ledger: Financial accounts, transactions, sync queues, SMS diagnostics, listening schedules, and reconciliation logs are encrypted on-device inside AES/HMAC authenticated envelopes before local storage.",
  "2. SMS & Notification Privacy: FinanceOS inspects ONLY newly arriving transaction alerts when permission is explicitly granted. It never scans historical SMS inbox messages and drops OTPs and promotional messages.",
  "3. Voice Capture Privacy: Speech recognition converts spoken phrases into text locally or through the OS recognizer without storing raw audio recordings on disk or in the cloud.",
  "4. Smart Feature Data Minimization: Wealth Advisor, executive reports, receipt extraction, and natural-language queries send strictly aggregated category and balance totals (or the single receipt photo you choose to scan); bank passwords, UPI PINs, CVVs, OTPs, account numbers, phone numbers, and raw SMS texts stay on your device.",
  "5. Export & Erasure Rights: You can export your complete ledger in JSON/CSV format or delete your cloud account and wipe all local data at any time from Settings.",
].join("\n\n");
