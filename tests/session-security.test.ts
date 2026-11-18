import AsyncStorage from "@react-native-async-storage/async-storage";
import { getSecurityPrefs, setSecurityPrefs } from "../lib/session";

const KEY = "finance-os-security";

describe("FinanceOS privacy preferences", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it("defaults to visible balances without an app lock setting", async () => {
    await expect(getSecurityPrefs()).resolves.toEqual({ privacyMode: false });
  });

  it("migrates older lock preferences and preserves privacy mode", async () => {
    await AsyncStorage.setItem(
      KEY,
      JSON.stringify({ biometricEnabled: true, autoLockMinutes: 1, privacyMode: true }),
    );

    await expect(getSecurityPrefs()).resolves.toEqual({ privacyMode: true });
    await expect(AsyncStorage.getItem(KEY)).resolves.toBe(JSON.stringify({ privacyMode: true }));
  });

  it("updates privacy mode without restoring retired lock preferences", async () => {
    await AsyncStorage.setItem(
      KEY,
      JSON.stringify({ biometricEnabled: true, autoLockMinutes: 5, privacyMode: false }),
    );

    await expect(setSecurityPrefs({ privacyMode: true })).resolves.toEqual({ privacyMode: true });
    await expect(AsyncStorage.getItem(KEY)).resolves.toBe(JSON.stringify({ privacyMode: true }));
  });

  it("falls back safely when saved preferences are malformed", async () => {
    await AsyncStorage.setItem(KEY, "not-json");

    await expect(getSecurityPrefs()).resolves.toEqual({ privacyMode: false });
  });
});
