import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";
import { readSecureLedger, writeSecureLedger } from "./secureLedgerStorage";

export type GeminiModelId =
  | "gemini-4-hydrogen"
  | "gemini-3.5-flash-lite"
  | "gemini-4-neon"
  | "gemini-4-carbon";

export interface GeminiModelOption {
  id: GeminiModelId;
  label: string;
  subtitle: string;
}

export const DEFAULT_GEMINI_MODEL: GeminiModelId = "gemini-4-hydrogen";
export const FAST_GEMINI_MODEL: GeminiModelId = "gemini-3.5-flash-lite";

export const GEMINI_MODEL_OPTIONS: GeminiModelOption[] = [
  {
    id: "gemini-4-hydrogen",
    label: "Gemini 4 Hydrogen",
    subtitle: "Balanced flagship model for financial coaching & insights (default)",
  },
  {
    id: "gemini-3.5-flash-lite",
    label: "Gemini 3.5 Flash-Lite",
    subtitle: "Lowest-latency model for quick searches, voice parsing & receipt scans",
  },
  {
    id: "gemini-4-neon",
    label: "Gemini 4 Neon",
    subtitle: "Frontier intelligence with fast deep financial analysis",
  },
  {
    id: "gemini-4-carbon",
    label: "Gemini 4 Carbon",
    subtitle: "Strongest reasoning model for complex portfolio & budget breakdowns",
  },
];

const GEMINI_KEY_SECURESTORE_KEY = "financeos_gemini_api_key_v1";
const GEMINI_PREFS_LEDGER_KEY = "financeos_gemini_prefs_v1";

type StoredGeminiPrefs = {
  apiKey?: string;
  preferredModel?: GeminiModelId;
  updatedAt?: string;
};

const VALID_MODELS = new Set<GeminiModelId>(GEMINI_MODEL_OPTIONS.map((m) => m.id));

function sanitizeModel(value: unknown): GeminiModelId {
  return typeof value === "string" && VALID_MODELS.has(value as GeminiModelId)
    ? (value as GeminiModelId)
    : DEFAULT_GEMINI_MODEL;
}

async function readNativeSecureKey(): Promise<string | null> {
  if (Platform.OS === "web") return null;
  try {
    const SecureStore = require("expo-secure-store");
    if (typeof SecureStore.getItemAsync === "function") {
      const value = await SecureStore.getItemAsync(GEMINI_KEY_SECURESTORE_KEY);
      return value && value.trim() ? value.trim() : null;
    }
  } catch {
    // Fall back to encrypted ledger below
  }
  return null;
}

async function writeNativeSecureKey(apiKey: string | null): Promise<void> {
  if (Platform.OS === "web") return;
  try {
    const SecureStore = require("expo-secure-store");
    if (apiKey === null) {
      if (typeof SecureStore.deleteItemAsync === "function") {
        await SecureStore.deleteItemAsync(GEMINI_KEY_SECURESTORE_KEY);
      }
      return;
    }
    if (typeof SecureStore.setItemAsync === "function") {
      await SecureStore.setItemAsync(GEMINI_KEY_SECURESTORE_KEY, apiKey, {
        keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
      });
    }
  } catch {
    // Encrypted ledger fallback remains active
  }
}

export async function getGeminiConfig(): Promise<{
  hasPersonalKey: boolean;
  apiKey: string | null;
  preferredModel: GeminiModelId;
}> {
  let prefs: StoredGeminiPrefs | null = null;
  try {
    const res = await readSecureLedger<StoredGeminiPrefs>(GEMINI_PREFS_LEDGER_KEY);
    prefs = res.data ?? null;
  } catch {
    prefs = null;
  }

  const nativeKey = await readNativeSecureKey();
  const ledgerKey = typeof prefs?.apiKey === "string" && prefs.apiKey.trim()
    ? prefs.apiKey.trim()
    : null;
  const apiKey = nativeKey || ledgerKey;

  return {
    hasPersonalKey: Boolean(apiKey),
    apiKey,
    preferredModel: sanitizeModel(prefs?.preferredModel),
  };
}

export async function setPersonalGeminiApiKey(
  apiKey: string,
  preferredModel?: GeminiModelId
): Promise<void> {
  const cleanKey = (apiKey || "").trim();
  if (cleanKey.length < 20 || /\s/.test(cleanKey)) {
    throw new Error("Enter a valid Google Gemini API key (starts with AIza...).");
  }

  const current = await getGeminiConfig();
  const nextModel = preferredModel ? sanitizeModel(preferredModel) : current.preferredModel;

  await writeNativeSecureKey(cleanKey);
  await writeSecureLedger(GEMINI_PREFS_LEDGER_KEY, {
    apiKey: cleanKey,
    preferredModel: nextModel,
    updatedAt: new Date().toISOString(),
  } satisfies StoredGeminiPrefs);
}

export async function setPreferredGeminiModel(preferredModel: GeminiModelId): Promise<void> {
  const current = await getGeminiConfig();
  await writeSecureLedger(GEMINI_PREFS_LEDGER_KEY, {
    apiKey: current.apiKey ?? undefined,
    preferredModel: sanitizeModel(preferredModel),
    updatedAt: new Date().toISOString(),
  } satisfies StoredGeminiPrefs);
}

export async function clearPersonalGeminiApiKey(): Promise<void> {
  const current = await getGeminiConfig();
  await writeNativeSecureKey(null);
  await writeSecureLedger(GEMINI_PREFS_LEDGER_KEY, {
    preferredModel: current.preferredModel,
    updatedAt: new Date().toISOString(),
  } satisfies StoredGeminiPrefs);
}

export async function wipeAllGeminiConfig(): Promise<void> {
  await writeNativeSecureKey(null);
  await AsyncStorage.removeItem(GEMINI_PREFS_LEDGER_KEY);
}
