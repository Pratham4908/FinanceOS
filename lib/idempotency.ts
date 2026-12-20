import { getPrivateStorageKey } from "./privateStorage";
import { readSecureLedger, writeSecureLedger } from "./secureLedgerStorage";

const KEY = "finance-os-idempotency-v1";
const writeLocks = new Map<string, Promise<unknown>>();

function runLocked<T>(storageKey: string, task: () => Promise<T>): Promise<T> {
  const prev = writeLocks.get(storageKey) ?? Promise.resolve();
  const next = prev.catch(() => undefined).then(task);
  const cleanup = next.then(
    () => {
      if (writeLocks.get(storageKey) === cleanup) writeLocks.delete(storageKey);
    },
    () => {
      if (writeLocks.get(storageKey) === cleanup) writeLocks.delete(storageKey);
    }
  );
  writeLocks.set(storageKey, cleanup);
  return next;
}

export async function hasSeenExternalId(externalId?: string): Promise<boolean> {
  if (!externalId) return false;
  try {
    const { data } = await readSecureLedger<string[]>(getPrivateStorageKey(KEY));
    const ids = Array.isArray(data) ? data : [];
    return ids.includes(externalId);
  } catch {
    return false;
  }
}

export async function rememberExternalId(externalId?: string): Promise<void> {
  if (!externalId) return;
  const storageKey = getPrivateStorageKey(KEY);
  await runLocked(storageKey, async () => {
    try {
      const { data } = await readSecureLedger<string[]>(storageKey);
      const ids = Array.isArray(data) ? data : [];
      if (!ids.includes(externalId)) {
        await writeSecureLedger(storageKey, [...ids.slice(-4999), externalId]);
      }
    } catch {
      // Do not overwrite unreadable encrypted records
    }
  });
}
