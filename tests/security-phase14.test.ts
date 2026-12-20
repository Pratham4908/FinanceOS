import fs from "fs";
import path from "path";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { beforeEach, describe, expect, it } from "@jest/globals";
import { resetCachedSecureLedgerKeyForTests } from "../lib/secureLedgerStorage";
import {
  clearAppPin,
  deleteAccountAndWipeLocalData,
  FINANCEOS_PRIVACY_POLICY_SUMMARY,
  hasAppPin,
  setAppPin,
  verifyAppPin,
} from "../lib/pinLock";
import { useFinanceStore } from "../lib/store";

describe("FinanceOS 2.0 Security Audit & Privacy Controls", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    resetCachedSecureLedgerKeyForTests();
    await clearAppPin();
  });

  it("hashes App PIN with cryptographic salt and enforces progressive lockout after 5 wrong attempts", async () => {
    await setAppPin("4829");
    expect(await hasAppPin()).toBe(true);

    // Plaintext PIN must never be stored in AsyncStorage
    const allKeys = await AsyncStorage.getAllKeys();
    for (const key of allKeys) {
      const value = await AsyncStorage.getItem(key);
      expect(value).not.toContain("4829");
    }

    const ok = await verifyAppPin("4829");
    expect(ok.valid).toBe(true);

    // Trigger 5 consecutive failures
    const now = Date.now();
    for (let i = 0; i < 4; i++) {
      const fail = await verifyAppPin("0000", now + i * 100);
      expect(fail.valid).toBe(false);
      expect(fail.lockedRemainingSeconds).toBe(0);
    }
    const fifth = await verifyAppPin("0000", now + 500);
    expect(fifth.valid).toBe(false);
    expect(fifth.lockedRemainingSeconds).toBe(30);

    // Even valid PIN is rejected during active lockout window
    const duringLockout = await verifyAppPin("4829", now + 5_000);
    expect(duringLockout.valid).toBe(false);
    expect(duringLockout.lockedRemainingSeconds).toBeGreaterThan(0);

    // Succeeds once lockout expires
    const afterLockout = await verifyAppPin("4829", now + 35_000);
    expect(afterLockout.valid).toBe(true);
  });

  it("wipes local device records cleanly on account deletion in local-only mode", async () => {
    await setAppPin("1357");
    useFinanceStore.setState({
      accounts: [{ id: "a-del", name: "Test Bank", institution: "HDFC", type: "bank", balance: 100, connected: false }],
    });
    const result = await deleteAccountAndWipeLocalData();
    expect(result.message).toContain("permanently wiped");
    expect(useFinanceStore.getState().accounts).toHaveLength(0);
    expect(await hasAppPin()).toBe(false);
  });

  it("never embeds API keys or Supabase service_role secrets inside client source files", () => {
    const root = path.resolve(__dirname, "..");
    const dirsToScan = ["app", "components", "lib", "constants"];
    const forbiddenTokens = ["SUPABASE_SERVICE_ROLE_KEY", "AIzaSy", "AQ.Ab8RN6"];
    const readRecursive = (dir: string): string[] => {
      if (!fs.existsSync(dir)) return [];
      return fs.readdirSync(dir).flatMap((entry) => {
        const full = path.join(dir, entry);
        if (fs.statSync(full).isDirectory()) return readRecursive(full);
        if (/\.(ts|tsx|js|jsx)$/.test(entry)) return [full];
        return [];
      });
    };

    for (const rel of dirsToScan) {
      for (const file of readRecursive(path.join(root, rel))) {
        const content = fs.readFileSync(file, "utf8");
        for (const token of forbiddenTokens) {
          expect(content).not.toContain(token);
        }
      }
    }
    expect(FINANCEOS_PRIVACY_POLICY_SUMMARY).toContain("raw audio recordings");
  });
});
