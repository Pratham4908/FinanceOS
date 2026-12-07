import { describe, it, expect, beforeEach, jest } from "@jest/globals";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  encryptLedgerPayload,
  decryptLedgerPayload,
  isEncryptedLedgerEnvelope,
  readSecureLedger,
  writeSecureLedger,
  resetCachedSecureLedgerKeyForTests,
} from "../lib/secureLedgerStorage";
import { setActiveUserId, useFinanceStore } from "../lib/store";
import { logger } from "../lib/logger";

describe("Encrypted Local Ledger Storage & Transparent Migration", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    resetCachedSecureLedgerKeyForTests();
    setActiveUserId(null);
  });

  it("encrypts and decrypts unicode financial payloads with unique random IVs", async () => {
    const key = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";
    const sample = JSON.stringify({
      accounts: [{ id: "acc-1", name: "HDFC Savings", balance: 250000 }],
      note: "₹1,50,000 PPF & SGB deposit",
    });

    const enc1 = await encryptLedgerPayload(sample, key);
    const enc2 = await encryptLedgerPayload(sample, key);

    expect(isEncryptedLedgerEnvelope(enc1)).toBe(true);
    expect(enc1).not.toContain("HDFC Savings");
    expect(enc1).not.toBe(enc2); // fresh random IV per write

    const dec1 = await decryptLedgerPayload(enc1, key);
    const dec2 = await decryptLedgerPayload(enc2, key);
    expect(dec1).toBe(sample);
    expect(dec2).toBe(sample);
  });

  it("rejects tampered ciphertext or wrong decryption keys", async () => {
    const keyA = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";
    const keyB = "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb";
    const enc = await encryptLedgerPayload('{"balance":99999}', keyA);

    await expect(decryptLedgerPayload(enc, keyB)).rejects.toThrow("integrity check failed");

    const parts = enc.split(":");
    // Flip a character in the ciphertext section
    const tamperedCipher = (parts[4][0] === "A" ? "B" : "A") + parts[4].slice(1);
    const tampered = [parts[0], parts[1], parts[2], parts[3], tamperedCipher].join(":");
    await expect(decryptLedgerPayload(tampered, keyA)).rejects.toThrow("integrity check failed");
  });

  it("transparently migrates legacy plaintext JSON records into encrypted storage on read", async () => {
    const storageKey = "finance-os-data:user_migration_test";
    const legacy = {
      accounts: [{ id: "acc-legacy", name: "SBI Salary", balance: 85000 }],
      transactions: [{ id: "tx-legacy", amount: 1200, category: "Food" }],
    };
    await AsyncStorage.setItem(storageKey, JSON.stringify(legacy));

    // Raw value starts as plaintext JSON
    const beforeRaw = await AsyncStorage.getItem(storageKey);
    expect(isEncryptedLedgerEnvelope(beforeRaw)).toBe(false);

    // First read migrates transparently
    const firstRead = await readSecureLedger<typeof legacy>(storageKey);
    expect(firstRead.migrated).toBe(true);
    expect(firstRead.data?.accounts[0].name).toBe("SBI Salary");

    // Raw value on disk is now encrypted and no longer exposes plaintext
    const afterRaw = await AsyncStorage.getItem(storageKey);
    expect(isEncryptedLedgerEnvelope(afterRaw)).toBe(true);
    expect(afterRaw).not.toContain("SBI Salary");

    // Subsequent read decrypts directly without re-migration
    const secondRead = await readSecureLedger<typeof legacy>(storageKey);
    expect(secondRead.migrated).toBe(false);
    expect(secondRead.data?.transactions[0].amount).toBe(1200);
  });

  it("persists and reloads encrypted data via writeSecureLedger and readSecureLedger", async () => {
    const storageKey = "finance-os-data:user_roundtrip";
    await writeSecureLedger(storageKey, { goals: [{ id: "g1", name: "Home", target: 5000000 }] });

    const raw = await AsyncStorage.getItem(storageKey);
    expect(isEncryptedLedgerEnvelope(raw)).toBe(true);
    expect(raw).not.toContain("5000000");

    const loaded = await readSecureLedger<{ goals: { id: string; name: string; target: number }[] }>(storageKey);
    expect(loaded.migrated).toBe(false);
    expect(loaded.data?.goals[0].target).toBe(5000000);
  });

  it("preserves an unreadable ledger instead of hydrating an empty replacement", async () => {
    const errorSpy = jest.spyOn(logger, "error").mockImplementation(() => {});
    const originalAccounts = useFinanceStore.getState().accounts;
    const damagedEnvelope = "enc:v1:malformed";
    await AsyncStorage.setItem("finance-os-data", damagedEnvelope);

    try {
      await expect(useFinanceStore.getState().hydrate()).rejects.toThrow("could not be safely opened");

      expect(await AsyncStorage.getItem("finance-os-data")).toBe(damagedEnvelope);
      expect(useFinanceStore.getState().accounts).toBe(originalAccounts);
      expect(errorSpy).toHaveBeenCalledWith("Encrypted ledger could not be read; preserving saved records");
    } finally {
      errorSpy.mockRestore();
    }
  });
});

