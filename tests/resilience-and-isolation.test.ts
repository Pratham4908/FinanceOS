import { describe, it, expect, beforeEach, jest } from "@jest/globals";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  enqueueSync,
  loadSyncQueue,
  updateSyncOperation,
  saveSyncQueue,
  chooseLatest,
  SyncOperation,
} from "../lib/syncQueue";
import { validateBackup, csvToTransactions } from "../lib/io";
import { reconcileTransactions, fingerprint } from "../lib/reconcile";
import { hasSeenExternalId, rememberExternalId } from "../lib/idempotency";
import { deleteFinanceAccountAndLocalData } from "../lib/accountDeletion";
import { useFinanceStore } from "../lib/store";
import { supabase } from "../lib/supabase";

describe("CI Reliability: Owner Isolation, Retries, Deletion, Restore & Duplicate Handling", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    useFinanceStore.setState({
      accounts: [],
      transactions: [],
      assets: [],
      liabilities: [],
      goals: [],
      budgets: [],
      holdings: [],
    });
  });

  describe("Owner Isolation", () => {
    it("ensures user-scoped storage keys are isolated per user ID", async () => {
      const userA = "usr_tenant_alpha_111";
      const userB = "usr_tenant_beta_222";

      const keyA = `finance-os-data:${userA}`;
      const keyB = `finance-os-data:${userB}`;

      await AsyncStorage.setItem(keyA, JSON.stringify({ balance: 50000 }));
      await AsyncStorage.setItem(keyB, JSON.stringify({ balance: 1200 }));

      const dataA = JSON.parse((await AsyncStorage.getItem(keyA)) || "{}");
      const dataB = JSON.parse((await AsyncStorage.getItem(keyB)) || "{}");

      expect(dataA.balance).toBe(50000);
      expect(dataB.balance).toBe(1200);
      expect(keyA).not.toBe(keyB);
    });

    it("isolates sync conflicts by resolving highest version timestamp", () => {
      const tenantRowLocal = { id: "tx-1", version: 100, user_id: "user-1", amount: 250 };
      const tenantRowRemoteStale = { id: "tx-1", version: 80, user_id: "user-1", amount: 200 };
      const tenantRowRemoteNewer = { id: "tx-1", version: 150, user_id: "user-1", amount: 300 };

      expect(chooseLatest(tenantRowLocal, tenantRowRemoteStale).amount).toBe(250);
      expect(chooseLatest(tenantRowLocal, tenantRowRemoteNewer).amount).toBe(300);
    });
  });

  describe("Retries & Sync Queue Resiliency", () => {
    it("enqueues operations with initial 0 attempts and increments attempt counter on retry", async () => {
      const op = await enqueueSync("transactions", "tx_test_101", "upsert", { amount: 1500 });
      expect(op.attempts).toBe(0);
      expect(op.entity).toBe("transactions");

      const queueBefore = await loadSyncQueue();
      expect(queueBefore.length).toBe(1);

      // Simulate retry increment
      await updateSyncOperation(op.id, {
        attempts: op.attempts + 1,
        lastError: "Network timeout: 503 Service Unavailable",
      });

      const queueAfter = await loadSyncQueue();
      expect(queueAfter[0].attempts).toBe(1);
      expect(queueAfter[0].lastError).toContain("503");
    });

    it("collapses duplicate pending sync operations for the same entity and entityId", async () => {
      await enqueueSync("accounts", "acc_main", "upsert", { balance: 100 });
      await enqueueSync("accounts", "acc_main", "upsert", { balance: 250 });

      const queue = await loadSyncQueue();
      expect(queue.length).toBe(1);
      expect(queue[0].payload.balance).toBe(250);
    });
  });

  describe("Duplicate Handling & Idempotency", () => {
    it("detects and remembers external transaction IDs across imports", async () => {
      const extId = "bank_ref_hdfc_tx_998877";

      expect(await hasSeenExternalId(extId)).toBe(false);

      await rememberExternalId(extId);
      expect(await hasSeenExternalId(extId)).toBe(true);

      // Re-remembering the same ID does not throw or corrupt storage
      await rememberExternalId(extId);
      expect(await hasSeenExternalId(extId)).toBe(true);
    });

    it("reconciles exact duplicate transaction records into a single canonical entry", () => {
      const baseTx = {
        id: "tx-local-1",
        accountId: "acc-1",
        amount: 500,
        type: "expense" as const,
        category: "Utilities",
        merchant: "Electricity Board",
        date: "2026-10-01T12:00:00Z",
        source: "manual" as const,
      };

      const duplicateIncoming = {
        ...baseTx,
        id: "tx-remote-2",
      };

      const result = reconcileTransactions([baseTx], [duplicateIncoming]);
      expect(result.duplicates.length).toBe(1);
      expect(result.transactions.length).toBe(1);
      expect(result.transactions[0].amount).toBe(500);
    });

    it("generates stable deterministic fingerprints for duplicate detection", () => {
      const txA = {
        accountId: "a1",
        amount: 999.5,
        type: "expense",
        merchant: "Retail Store",
        date: "2026-10-15T10:00:00Z",
      };
      const txB = { ...txA };

      expect(fingerprint(txA as any)).toBe(fingerprint(txB as any));
    });
  });

  describe("Backup Restore & Validation", () => {
    it("validates compliant backup payloads and accepts valid schemas", () => {
      const validBackup = {
        schemaVersion: 2,
        accounts: [{ id: "acc-1", name: "Savings", type: "bank", balance: 5000 }],
        transactions: [
          {
            id: "tx-1",
            accountId: "acc-1",
            date: "2026-10-10",
            type: "income",
            amount: 50000,
            category: "Salary",
          },
        ],
        assets: [],
        liabilities: [],
      };

      expect(validateBackup(validBackup)).toBe(true);
    });

    it("rejects malicious or corrupted backup files with invalid schemaVersion or broken types", () => {
      expect(validateBackup(null)).toBe(false);
      expect(validateBackup("corrupted string")).toBe(false);
      expect(validateBackup({ schemaVersion: 999 })).toBe(false);
      expect(
        validateBackup({
          schemaVersion: 2,
          accounts: [{ id: "acc-broken", balance: "not_a_number" }],
          transactions: [],
        })
      ).toBe(false);
    });

    it("rejects non-CSV content and validates headers during statement import", () => {
      const nonCsvContent = "{ bad: json, not: 'csv' }";
      expect(csvToTransactions(nonCsvContent)).toEqual([]);

      const missingRequiredHeaders = "header1,header2\nval1,val2";
      expect(csvToTransactions(missingRequiredHeaders)).toEqual([]);
    });
  });

  describe("Account & Local Storage Deletion", () => {
    it("removes all user-scoped keys and resets in-memory store upon deletion", async () => {
      const testUserId = "usr_delete_test_789";

      // Populate user-scoped AsyncStorage entries
      await AsyncStorage.setItem(`finance-os-data:${testUserId}`, JSON.stringify({ state: "active" }));
      await AsyncStorage.setItem(`finance-os-connections-v1:${testUserId}`, JSON.stringify([]));
      await AsyncStorage.setItem(`finance-os-cloud-entity-ids:${testUserId}`, JSON.stringify({}));
      await AsyncStorage.setItem(`finance-os-idempotency-v1:${testUserId}:op`, "seen");
      await AsyncStorage.setItem("unrelated-app-preference", "keep_this_setting");

      useFinanceStore.setState({
        accounts: [{ id: "a1", name: "To Delete", institution: "Bank", type: "bank", balance: 100, connected: false }],
      });

      if (!supabase) {
        await expect(deleteFinanceAccountAndLocalData()).rejects.toThrow("not connected to its account service");
        expect(await AsyncStorage.getItem(`finance-os-data:${testUserId}`)).not.toBeNull();
        expect(await AsyncStorage.getItem(`finance-os-connections-v1:${testUserId}`)).not.toBeNull();
        expect(await AsyncStorage.getItem(`finance-os-cloud-entity-ids:${testUserId}`)).not.toBeNull();
        expect(await AsyncStorage.getItem(`finance-os-idempotency-v1:${testUserId}:op`)).toBe("seen");
        expect(await AsyncStorage.getItem("unrelated-app-preference")).toBe("keep_this_setting");
        expect(useFinanceStore.getState().accounts).toHaveLength(1);
        return;
      }

      // Mock active session and Edge Function invoke
      jest.spyOn(supabase.auth, "getSession").mockResolvedValue({
        data: {
          session: {
            user: { id: testUserId } as any,
            access_token: "mock_jwt",
          } as any,
        },
        error: null,
      });

      jest.spyOn(supabase.auth, "signOut").mockResolvedValue({
        error: null,
      });

      const originalFetch = global.fetch;
      (global as any).fetch = jest.fn().mockImplementation(async () => {
        return {
          ok: true,
          status: 200,
          headers: new Headers({ "content-type": "application/json" }),
          json: async () => ({ ok: true, userId: testUserId }),
          text: async () => JSON.stringify({ ok: true, userId: testUserId }),
          blob: async () => new Blob([JSON.stringify({ ok: true, userId: testUserId })]),
        };
      });

      await deleteFinanceAccountAndLocalData();

      // Check all user keys are deleted
      expect(await AsyncStorage.getItem(`finance-os-data:${testUserId}`)).toBeNull();
      expect(await AsyncStorage.getItem(`finance-os-connections-v1:${testUserId}`)).toBeNull();
      expect(await AsyncStorage.getItem(`finance-os-cloud-entity-ids:${testUserId}`)).toBeNull();
      expect(await AsyncStorage.getItem(`finance-os-idempotency-v1:${testUserId}:op`)).toBeNull();

      // Global non-user preference preserved
      expect(await AsyncStorage.getItem("unrelated-app-preference")).toBe("keep_this_setting");

      // In-memory store cleared
      expect(useFinanceStore.getState().accounts.length).toBe(0);

      global.fetch = originalFetch;
    });
  });
});
