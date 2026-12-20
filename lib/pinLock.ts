import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";
import {
  hmacSha256,
  readSecureLedger,
  sha256Bytes,
  writeSecureLedger,
} from "./secureLedgerStorage";
import { wipeAllGeminiConfig } from "./geminiConfig";
import { supabase } from "./supabase";
import { useFinanceStore } from "./store";

const PIN_RECORD_KEY = "financeos_app_pin_hash_v1";
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MS = 30_000;

export type StoredPinRecord = {
  version?: 1 | 2;
  saltHex: string;
  hashHex: string;
  failedAttempts: number;
  lockedUntil: number;
  updatedAt: string;
};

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
    lockedUntil: 0,
    updatedAt: new Date().toISOString(),
  });
}

export async function verifyAppPin(
  pin: string,
  nowMs = Date.now()
): Promise<{ valid: boolean; lockedRemainingSeconds: number; message: string }> {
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
      lockedUntil: 0,
      updatedAt: new Date().toISOString(),
    });
    return { valid: true, lockedRemainingSeconds: 0, message: "Unlocked." };
  }

  const nextFailures = (rec.failedAttempts || 0) + 1;
  const shouldLock = nextFailures >= MAX_FAILED_ATTEMPTS;
  await writePinRecord({
    ...rec,
    failedAttempts: shouldLock ? 0 : nextFailures,
    lockedUntil: shouldLock ? nowMs + LOCKOUT_MS : 0,
  });

  return {
    valid: false,
    lockedRemainingSeconds: shouldLock ? Math.ceil(LOCKOUT_MS / 1000) : 0,
    message: shouldLock
      ? "Too many wrong PIN attempts. Locked for 30 seconds."
      : `Incorrect PIN (${MAX_FAILED_ATTEMPTS - nextFailures} attempts remaining).`,
  };
}

export async function clearAppPin(): Promise<void> {
  await writePinRecord(null);
}

export async function deleteAccountAndWipeLocalData(): Promise<{ cloudDeleted: boolean; message: string }> {
  let cloudDeleted = false;
  if (supabase) {
    const { data: sessionData } = await supabase.auth.getSession();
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
  await clearAppPin();
  await wipeAllGeminiConfig();
  const keys = await AsyncStorage.getAllKeys();
  const appKeys = keys.filter(
    (k) => k.startsWith("financeos") || k.startsWith("finance-os") || k.startsWith("sb-")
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
  "4. Gemini AI Data Minimization: When connected, Financial Copilot sends strictly aggregated category/balance summaries through an authenticated Supabase Edge Function proxy; bank account numbers, phone numbers, and raw SMS texts are stripped.",
  "5. Export & Erasure Rights: You can export your complete ledger in JSON/CSV format or delete your cloud account and wipe all local data at any time from Settings.",
].join("\n\n");
