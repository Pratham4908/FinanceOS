import { NativeModules, Platform } from "react-native";
import Constants from "expo-constants";
import * as FileSystem from "expo-file-system";
import * as IntentLauncher from "expo-intent-launcher";
import * as Linking from "expo-linking";
import AsyncStorage from "@react-native-async-storage/async-storage";

const nativeBuild = Number(Constants?.nativeBuildVersion);
export const CURRENT_APP_VERSION =
  typeof Constants?.expoConfig?.version === "string" && Constants.expoConfig.version.trim()
    ? Constants.expoConfig.version.trim()
    : "2.0.0";
export const CURRENT_APP_BUILD =
  Number.isFinite(nativeBuild) && nativeBuild > 0 ? nativeBuild : 2040;

const DISMISSED_UPDATE_KEY = "financeos_dismissed_update_version";

export interface AppUpdateManifest {
  version: string;
  versionCode: number;
  releaseDate: string;
  title: string;
  changelog: string[];
  apkUrl: string;
  sha256?: string;
  directDownloadUrl?: string;
  releaseNotes?: string;
  mandatory?: boolean;
}

export interface CheckUpdateResult {
  updateAvailable: boolean;
  isMandatory: boolean;
  manifest: AppUpdateManifest | null;
  currentVersion: string;
  currentBuild: number;
}

export const UPDATE_MANIFEST_ENDPOINTS = [
  "https://github.com/Pratham4908/FinanceOS/releases/latest/download/app-version.json",
  "https://raw.githubusercontent.com/Pratham4908/FinanceOS/main/app-version.json",
  "https://cdn.jsdelivr.net/gh/Pratham4908/FinanceOS@main/app-version.json",
];

/**
 * Checks remote endpoints for a newer build of FinanceOS
 */
export async function checkForAppUpdate(ignoreDismissed = false): Promise<CheckUpdateResult> {
  let manifest: AppUpdateManifest | null = null;

  for (const url of UPDATE_MANIFEST_ENDPOINTS) {
    const controller = typeof AbortController === "function" ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), 8000) : null;
    try {
      const cacheBuster = `?_cb=${Date.now()}`;
      const res = await fetch(url + cacheBuster, {
        headers: { "Cache-Control": "no-cache" },
        ...(controller ? { signal: controller.signal } : {}),
      });
      if (res.ok) {
        const data = await res.json();
        if (data && data.versionCode) {
          manifest = data as AppUpdateManifest;
          break;
        }
      }
    } catch {
      // Try next endpoint
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  if (!manifest) {
    return {
      updateAvailable: false,
      isMandatory: false,
      manifest: null,
      currentVersion: CURRENT_APP_VERSION,
      currentBuild: CURRENT_APP_BUILD,
    };
  }

  const updateAvailable = manifest.versionCode > CURRENT_APP_BUILD;

  if (!updateAvailable) {
    return {
      updateAvailable: false,
      isMandatory: false,
      manifest,
      currentVersion: CURRENT_APP_VERSION,
      currentBuild: CURRENT_APP_BUILD,
    };
  }

  // Check if dismissed previously
  if (!ignoreDismissed && !manifest.mandatory) {
    try {
      const dismissed = await AsyncStorage.getItem(DISMISSED_UPDATE_KEY);
      if (dismissed === String(manifest.versionCode)) {
        return {
          updateAvailable: false,
          isMandatory: false,
          manifest,
          currentVersion: CURRENT_APP_VERSION,
          currentBuild: CURRENT_APP_BUILD,
        };
      }
    } catch {}
  }

  return {
    updateAvailable: true,
    isMandatory: !!manifest.mandatory,
    manifest,
    currentVersion: CURRENT_APP_VERSION,
    currentBuild: CURRENT_APP_BUILD,
  };
}

/**
 * Dismisses a specific update build number so user isn't pestered every launch
 */
export async function dismissUpdate(versionCode: number): Promise<void> {
  try {
    await AsyncStorage.setItem(DISMISSED_UPDATE_KEY, String(versionCode));
  } catch {}
}

function isTrustedHttpsUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * Downloads and installs the APK directly on Android device
 */
export async function downloadAndInstallApk(
  apkUrl: string,
  onProgress?: (progressPercent: number) => void,
  expectedSha256?: string
): Promise<{ success: boolean; error?: string }> {
  if (!isTrustedHttpsUrl(apkUrl)) {
    return {
      success: false,
      error: "Rejected insecure update URL. Updates must be delivered over HTTPS.",
    };
  }

  try {
    if (Platform.OS !== "android") {
      await Linking.openURL(apkUrl);
      return { success: true };
    }

    const downloadDir = FileSystem.cacheDirectory || FileSystem.documentDirectory;
    if (!downloadDir) {
      return { success: false, error: "Device cache directory is unavailable." };
    }
    const targetFileUri = `${downloadDir}FinanceOS-update.apk`;

    // Delete older cached update APK if present
    const fileInfo = await FileSystem.getInfoAsync(targetFileUri);
    if (fileInfo.exists) {
      await FileSystem.deleteAsync(targetFileUri, { idempotent: true });
    }

    const downloadResumable = FileSystem.createDownloadResumable(
      apkUrl,
      targetFileUri,
      {},
      (downloadProgress) => {
        if (downloadProgress.totalBytesExpectedToWrite > 0 && onProgress) {
          const progress = Math.min(
            100,
            Math.round(
              (downloadProgress.totalBytesWritten /
                downloadProgress.totalBytesExpectedToWrite) *
                100
            )
          );
          onProgress(progress);
        }
      }
    );

    const downloadResult = await downloadResumable.downloadAsync();
    if (!downloadResult || !downloadResult.uri) {
      throw new Error("Download completed without valid file URI.");
    }
    if (
      typeof downloadResult.status === "number" &&
      (downloadResult.status < 200 || downloadResult.status >= 300)
    ) {
      await FileSystem.deleteAsync(downloadResult.uri, { idempotent: true }).catch(() => {});
      return {
        success: false,
        error: `Update package download failed (HTTP ${downloadResult.status}).`,
      };
    }

    const downloadedInfo = await FileSystem.getInfoAsync(downloadResult.uri, {
      md5: true,
    });
    if (!downloadedInfo.exists || (typeof (downloadedInfo as any).size === "number" && (downloadedInfo as any).size <= 0)) {
      throw new Error("Downloaded APK file is empty or corrupted.");
    }

    if (expectedSha256 && expectedSha256.trim()) {
      const normalizedExpected = expectedSha256.trim().toLowerCase();
      if (!/^[0-9a-f]{64}$/.test(normalizedExpected)) {
        await FileSystem.deleteAsync(downloadResult.uri, { idempotent: true }).catch(() => {});
        return {
          success: false,
          error: "Update manifest checksum format is invalid.",
        };
      }
      const nativeCapture = NativeModules?.FinanceNotificationCapture as
        | { computeFileSha256?: (uri: string) => Promise<string> }
        | undefined;
      if (typeof nativeCapture?.computeFileSha256 === "function") {
        const actualSha256 = (await nativeCapture.computeFileSha256(downloadResult.uri)).trim().toLowerCase();
        if (!actualSha256 || actualSha256 !== normalizedExpected) {
          await FileSystem.deleteAsync(downloadResult.uri, { idempotent: true }).catch(() => {});
          return {
            success: false,
            error: "Downloaded APK failed SHA-256 integrity verification and was discarded.",
          };
        }
      }
    }

    // Convert file:// to content:// URI so Android PackageInstaller can access it
    const contentUri = await FileSystem.getContentUriAsync(downloadResult.uri);

    // Launch Android Package Installer intent directly
    await IntentLauncher.startActivityAsync("android.intent.action.VIEW", {
      data: contentUri,
      flags: 1, // FLAG_GRANT_READ_URI_PERMISSION
      type: "application/vnd.android.package-archive",
    });

    return { success: true };
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || "Failed to download or launch APK installer.",
    };
  }
}
