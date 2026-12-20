import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";

export type AdvisorModelId =
  | "gemini-3.5-flash-lite"
  | "gemini-4-hydrogen"
  | "gemini-4-neon";

export const DEFAULT_ADVISOR_MODEL: AdvisorModelId = "gemini-3.5-flash-lite";
export const MODEL_FALLBACK_ORDER: AdvisorModelId[] = [
  "gemini-3.5-flash-lite",
  "gemini-4-hydrogen",
  "gemini-4-neon",
];

// Legacy storage keys from previous versions that must be removed on account erasure.
const LEGACY_GEMINI_SECURESTORE_KEY = "financeos_gemini_api_key_v1";
const LEGACY_GEMINI_PREFS_LEDGER_KEY = "financeos_gemini_prefs_v1";

export interface RuntimeAdvisorConfig {
  apiKey: string | null;
  projectNumber: string | null;
  projectName: string | null;
  preferredModel: AdvisorModelId;
}

function readEnvTrimmed(value: string | undefined): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

export function getAdvisorConfig(): RuntimeAdvisorConfig {
  const envObj = typeof process !== "undefined" && process.env ? (process.env as Record<string, string | undefined>) : undefined;
  const apiKey =
    readEnvTrimmed(process.env.EXPO_PUBLIC_AI_API_KEY) ||
    readEnvTrimmed(envObj?.["EXPO_PUBLIC_AI_API_KEY"]) ||
    readEnvTrimmed(envObj?.["AI_API_KEY"]);
  const projectNumber =
    readEnvTrimmed(process.env.EXPO_PUBLIC_AI_PROJECT_NUMBER) ||
    readEnvTrimmed(envObj?.["EXPO_PUBLIC_AI_PROJECT_NUMBER"]) ||
    readEnvTrimmed(envObj?.["AI_PROJECT_NUMBER"]);
  const projectName =
    readEnvTrimmed(process.env.EXPO_PUBLIC_AI_PROJECT_NAME) ||
    readEnvTrimmed(envObj?.["EXPO_PUBLIC_AI_PROJECT_NAME"]) ||
    readEnvTrimmed(envObj?.["AI_PROJECT_NAME"]) ||
    (projectNumber ? `projects/${projectNumber}` : null);

  return {
    apiKey,
    projectNumber,
    projectName,
    preferredModel: DEFAULT_ADVISOR_MODEL,
  };
}

export async function wipeLegacyAdvisorConfig(): Promise<void> {
  if (Platform.OS !== "web") {
    try {
      const SecureStore = require("expo-secure-store");
      if (typeof SecureStore.deleteItemAsync === "function") {
        await SecureStore.deleteItemAsync(LEGACY_GEMINI_SECURESTORE_KEY);
      }
    } catch {
      // ignore if native store unavailable
    }
  }
  await AsyncStorage.removeItem(LEGACY_GEMINI_PREFS_LEDGER_KEY).catch(() => undefined);
}
