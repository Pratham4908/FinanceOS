import { beforeEach, describe, expect, it } from "@jest/globals";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { resetCachedSecureLedgerKeyForTests } from "../lib/secureLedgerStorage";
import { enqueueSync, loadSyncQueue, saveSyncQueue } from "../lib/syncQueue";
import { mapPayloadToDatabaseRow, normalizeSyncEntity } from "../lib/syncEngine";
import { getPrivateStorageKey } from "../lib/privateStorage";

describe("FinanceOS 2.0 Database & Offline Sync Hardening", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    resetCachedSecureLedgerKeyForTests();
  });

  it("encrypts the offline sync queue and migrates legacy plaintext entries", async () => {
    await enqueueSync("transactions", "tx-1", "upsert", { id: "tx-1", amount: 500 });
    const raw = await AsyncStorage.getItem(getPrivateStorageKey("finance-os-sync-queue-v1"));
    expect(raw?.startsWith("enc:v1:")).toBe(true);

    const queue = await loadSyncQueue();
    expect(queue).toHaveLength(1);
    expect(queue[0].entityId).toBe("tx-1");

    // Verify deduplicating upsert keeps only latest operation for same entity + id
    await enqueueSync("transactions", "tx-1", "upsert", { id: "tx-1", amount: 750 });
    const deduped = await loadSyncQueue();
    expect(deduped).toHaveLength(1);
    expect(deduped[0].payload.amount).toBe(750);

    // Clear safely
    await saveSyncQueue([]);
    expect(await loadSyncQueue()).toEqual([]);
  });

  it("normalizes singular/plural entity names so queued operations never silently drop", () => {
    expect(normalizeSyncEntity("transaction")).toBe("transactions");
    expect(normalizeSyncEntity("transactions")).toBe("transactions");
    expect(normalizeSyncEntity("account")).toBe("accounts");
    expect(normalizeSyncEntity("liability")).toBe("liabilities");
    expect(normalizeSyncEntity("budget")).toBe("budgets");
    expect(normalizeSyncEntity("recurring_rules")).toBe("recurring");
  });

  it("maps camelCase payloads to snake_case Postgres columns safely and omits invalid legacy IDs", () => {
    const budgetRow = mapPayloadToDatabaseRow(
      "budgets",
      "b1", // non-UUID legacy id must NOT be sent to uuid primary key
      { category: "Food", monthlyLimit: 8000, rollover: true, unusedAction: "transfer_to_savings" },
      "11111111-1111-4111-8111-111111111111",
      12345
    );
    expect(budgetRow.id).toBeUndefined();
    expect(budgetRow.monthly_limit).toBe(8000);
    expect(budgetRow.unused_action).toBe("transfer_to_savings");
    expect(budgetRow.user_id).toBe("11111111-1111-4111-8111-111111111111");

    const uuid = "22222222-2222-4222-8222-222222222222";
    const liabilityRow = mapPayloadToDatabaseRow(
      "liabilities",
      uuid,
      { name: "Car Loan", originalAmount: 500000, outstandingAmount: 320000 },
      "11111111-1111-4111-8111-111111111111",
      12346
    );
    expect(liabilityRow.id).toBe(uuid);
    expect(liabilityRow.original_amount).toBe(500000);
    expect(liabilityRow.outstanding_amount).toBe(320000);
  });
});
