import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";
import { Platform } from "react-native";
import { readSecureLedger, writeSecureLedger } from "./secureLedgerStorage";

const url = process.env.EXPO_PUBLIC_SUPABASE_URL || "";
const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || "";
const SECURE_CHUNK_SIZE = 1800;

async function readNativeChunkedSecureStore(storageKey: string): Promise<string | null> {
  if (Platform.OS === "web") return null;
  try {
    const SecureStore = require("expo-secure-store");
    if (typeof SecureStore.getItemAsync !== "function") return null;
    const countRaw = await SecureStore.getItemAsync(`${storageKey}__chunks`);
    if (countRaw) {
      const count = Number(countRaw);
      if (Number.isInteger(count) && count > 0 && count <= 32) {
        const parts: string[] = [];
        for (let i = 0; i < count; i++) {
          const part = await SecureStore.getItemAsync(`${storageKey}__chunk_${i}`);
          if (part === null) return null;
          parts.push(part);
        }
        return parts.join("");
      }
    }
    const single = await SecureStore.getItemAsync(storageKey);
    return single ?? null;
  } catch {
    return null;
  }
}

async function writeNativeChunkedSecureStore(storageKey: string, value: string): Promise<boolean> {
  if (Platform.OS === "web") return false;
  try {
    const SecureStore = require("expo-secure-store");
    if (typeof SecureStore.setItemAsync !== "function") return false;
    const prevCountRaw = await SecureStore.getItemAsync(`${storageKey}__chunks`);
    const prevCount = prevCountRaw ? Number(prevCountRaw) : 0;

    if (value.length <= SECURE_CHUNK_SIZE) {
      await SecureStore.setItemAsync(storageKey, value, {
        keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
      });
      if (typeof SecureStore.deleteItemAsync === "function") {
        await SecureStore.deleteItemAsync(`${storageKey}__chunks`).catch(() => {});
        for (let i = 0; i < prevCount; i++) {
          await SecureStore.deleteItemAsync(`${storageKey}__chunk_${i}`).catch(() => {});
        }
      }
      return true;
    }

    const chunks: string[] = [];
    for (let i = 0; i < value.length; i += SECURE_CHUNK_SIZE) {
      chunks.push(value.slice(i, i + SECURE_CHUNK_SIZE));
    }
    for (let i = 0; i < chunks.length; i++) {
      await SecureStore.setItemAsync(`${storageKey}__chunk_${i}`, chunks[i], {
        keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
      });
    }
    await SecureStore.setItemAsync(`${storageKey}__chunks`, String(chunks.length), {
      keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
    });
    if (typeof SecureStore.deleteItemAsync === "function") {
      await SecureStore.deleteItemAsync(storageKey).catch(() => {});
      for (let i = chunks.length; i < prevCount; i++) {
        await SecureStore.deleteItemAsync(`${storageKey}__chunk_${i}`).catch(() => {});
      }
    }
    return true;
  } catch {
    return false;
  }
}

async function removeNativeChunkedSecureStore(storageKey: string): Promise<void> {
  if (Platform.OS === "web") return;
  try {
    const SecureStore = require("expo-secure-store");
    if (typeof SecureStore.deleteItemAsync !== "function") return;
    const prevCountRaw = await SecureStore.getItemAsync(`${storageKey}__chunks`);
    const prevCount = prevCountRaw ? Number(prevCountRaw) : 0;
    await SecureStore.deleteItemAsync(storageKey).catch(() => {});
    await SecureStore.deleteItemAsync(`${storageKey}__chunks`).catch(() => {});
    for (let i = 0; i < prevCount; i++) {
      await SecureStore.deleteItemAsync(`${storageKey}__chunk_${i}`).catch(() => {});
    }
  } catch {
    // Ignore cleanup errors
  }
}

const encryptedAuthStorage = {
  async getItem(storageKey: string): Promise<string | null> {
    const secureVal = await readNativeChunkedSecureStore(storageKey);
    if (secureVal !== null) return secureVal;

    const raw = await AsyncStorage.getItem(storageKey);
    if (!raw) return null;

    try {
      const { data } = await readSecureLedger<string | Record<string, unknown>>(storageKey);
      const serialized =
        typeof data === "string" ? data : data ? JSON.stringify(data) : raw;
      if (Platform.OS !== "web") {
        const storedInKeychain = await writeNativeChunkedSecureStore(storageKey, serialized);
        if (storedInKeychain) {
          await AsyncStorage.removeItem(storageKey).catch(() => {});
        }
      }
      return serialized;
    } catch {
      return raw;
    }
  },

  async setItem(storageKey: string, value: string): Promise<void> {
    if (Platform.OS !== "web") {
      const storedInKeychain = await writeNativeChunkedSecureStore(storageKey, value);
      if (storedInKeychain) {
        await AsyncStorage.removeItem(storageKey).catch(() => {});
        return;
      }
    }
    try {
      await writeSecureLedger(storageKey, value);
    } catch {
      await AsyncStorage.setItem(storageKey, value);
    }
  },

  async removeItem(storageKey: string): Promise<void> {
    await removeNativeChunkedSecureStore(storageKey);
    await AsyncStorage.removeItem(storageKey).catch(() => {});
  },
};

export const supabase =
  url && key
    ? createClient(url, key, {
        auth: {
          storage: encryptedAuthStorage,
          autoRefreshToken: true,
          persistSession: true,
          detectSessionInUrl: Platform.OS === "web",
        },
      })
    : null;

export function isSupabaseConfigured() {
  return !!supabase;
}
