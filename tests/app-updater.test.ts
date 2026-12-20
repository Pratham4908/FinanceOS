import { Platform } from "react-native";
import * as FileSystem from "expo-file-system";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  CURRENT_APP_VERSION,
  CURRENT_APP_BUILD,
  UPDATE_MANIFEST_ENDPOINTS,
  checkForAppUpdate,
  dismissUpdate,
  downloadAndInstallApk,
} from "../lib/appUpdater";

jest.mock("expo-file-system", () => {
  const actual = jest.requireActual("expo-file-system");
  return {
    __esModule: true,
    ...actual,
    cacheDirectory: "file:///cache/",
  };
});

describe("In-App Direct Update Engine", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    (global as any).fetch = undefined;
    jest.restoreAllMocks();
  });

  it("has valid semver, build integer constants, and main/release manifest endpoints", () => {
    expect(CURRENT_APP_VERSION).toMatch(/^\d+\.\d+\.\d+$/);
    expect(CURRENT_APP_BUILD).toBeGreaterThanOrEqual(1000);
    expect(UPDATE_MANIFEST_ENDPOINTS.every((u) => !u.includes("@master") && !u.includes("/master/"))).toBe(true);
    expect(UPDATE_MANIFEST_ENDPOINTS[0]).toContain("/releases/latest/download/app-version.json");
  });

  it("detects update when remote versionCode is higher than current build", async () => {
    const mockManifest = {
      version: "2.0.1",
      versionCode: CURRENT_APP_BUILD + 1,
      releaseDate: "2026-12-20",
      title: "FinanceOS Update",
      changelog: ["Smooth Living Net Worth animations", "Direct APK updates"],
      apkUrl: "https://example.com/FinanceOS-release.apk",
      mandatory: false,
    };

    (global as any).fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => mockManifest,
    });

    const res = await checkForAppUpdate();
    expect(res.updateAvailable).toBe(true);
    expect(res.manifest?.versionCode).toBe(CURRENT_APP_BUILD + 1);
    expect(res.manifest?.title).toBe("FinanceOS Update");
  });

  it("does not trigger update when remote versionCode is equal or lower", async () => {
    const mockManifest = {
      version: "2.0.0",
      versionCode: CURRENT_APP_BUILD,
      releaseDate: "2026-12-20",
      title: "Up to Date",
      changelog: [],
      apkUrl: "https://example.com/FinanceOS-release.apk",
    };

    (global as any).fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => mockManifest,
    });

    const res = await checkForAppUpdate();
    expect(res.updateAvailable).toBe(false);
  });

  it("respects dismissed update build number unless ignoreDismissed is true", async () => {
    const dismissedBuild = CURRENT_APP_BUILD + 4;
    const mockManifest = {
      version: "2.0.1",
      versionCode: dismissedBuild,
      releaseDate: "2026-12-20",
      title: "Optional Update",
      changelog: ["Bug fixes"],
      apkUrl: "https://example.com/FinanceOS-release.apk",
      mandatory: false,
    };

    (global as any).fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => mockManifest,
    });

    await dismissUpdate(dismissedBuild);

    const res = await checkForAppUpdate(false);
    expect(res.updateAvailable).toBe(false);

    const forceRes = await checkForAppUpdate(true);
    expect(forceRes.updateAvailable).toBe(true);
  });

  it("rejects HTTP error downloads (e.g. 404) before launching package installer", async () => {
    const originalOs = Platform.OS;
    (Platform as any).OS = "android";
    try {
      jest.spyOn(FileSystem, "getInfoAsync").mockResolvedValue({ exists: false } as any);
      jest.spyOn(FileSystem, "deleteAsync").mockResolvedValue(undefined as any);
      jest.spyOn(FileSystem, "createDownloadResumable").mockReturnValue({
        downloadAsync: jest.fn().mockResolvedValue({
          uri: "file:///cache/FinanceOS-update.apk",
          status: 404,
        }),
      } as any);

      const res = await downloadAndInstallApk("https://example.com/FinanceOS-release.apk");
      expect(res.success).toBe(false);
      expect(res.error).toMatch(/404/i);
    } finally {
      (Platform as any).OS = originalOs;
    }
  });
});
