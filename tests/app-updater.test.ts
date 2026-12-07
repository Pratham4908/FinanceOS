import {
  CURRENT_APP_VERSION,
  CURRENT_APP_BUILD,
  checkForAppUpdate,
  dismissUpdate,
} from "../lib/appUpdater";
import AsyncStorage from "@react-native-async-storage/async-storage";

describe("In-App Direct Update Engine", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    // Reset fetch mock
    (global as any).fetch = undefined;
  });

  it("has valid semver and build integer constants", () => {
    expect(CURRENT_APP_VERSION).toMatch(/^\d+\.\d+\.\d+$/);
    expect(CURRENT_APP_BUILD).toBeGreaterThanOrEqual(1000);
  });

  it("detects update when remote versionCode is higher than current build", async () => {
    const mockManifest = {
      version: "1.0.1",
      versionCode: CURRENT_APP_BUILD + 1,
      releaseDate: "2026-10-31",
      title: "FinancesOS Major Update",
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
    expect(res.manifest?.title).toBe("FinancesOS Major Update");
  });

  it("does not trigger update when remote versionCode is equal or lower", async () => {
    const mockManifest = {
      version: "1.0.0",
      versionCode: CURRENT_APP_BUILD,
      releaseDate: "2026-10-31",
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
      version: "1.0.1",
      versionCode: dismissedBuild,
      releaseDate: "2026-10-31",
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

    // Normal check should ignore it
    const res = await checkForAppUpdate(false);
    expect(res.updateAvailable).toBe(false);

    // Force check (e.g. from Settings "Check for Updates" button) should still detect it
    const forceRes = await checkForAppUpdate(true);
    expect(forceRes.updateAvailable).toBe(true);
  });
});
