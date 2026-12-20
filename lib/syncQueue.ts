import AsyncStorage from "@react-native-async-storage/async-storage";
import { getPrivateStorageKey } from "./privateStorage";
import { readSecureLedger, writeSecureLedger } from "./secureLedgerStorage";

const KEY = "finance-os-sync-queue-v1";

export type SyncOperation = {
  id: string;
  entity: string;
  entityId: string;
  action: "upsert" | "delete";
  payload: any;
  version: number;
  createdAt: string;
  attempts: number;
  lastError?: string;
};

export async function loadSyncQueue(): Promise<SyncOperation[]> {
  const storageKey = getPrivateStorageKey(KEY);
  try {
    const { data } = await readSecureLedger<SyncOperation[]>(storageKey);
    if (Array.isArray(data)) return data;
    // Fallback check in case unencrypted string existed directly
    const raw = await AsyncStorage.getItem(storageKey);
    if (!raw || raw.startsWith("enc:v1:")) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      await writeSecureLedger(storageKey, parsed);
      return parsed;
    }
    return [];
  } catch {
    return [];
  }
}

let syncQueueChain: Promise<void> = Promise.resolve();

function withQueueLock<T>(task: () => Promise<T>): Promise<T> {
  const run = syncQueueChain.then(task, task);
  syncQueueChain = run.then(
    () => undefined,
    () => undefined
  );
  return run;
}

export async function saveSyncQueue(q: SyncOperation[]) {
  const storageKey = getPrivateStorageKey(KEY);
  await writeSecureLedger(storageKey, q);
}

export async function enqueueSync(
  entity: string,
  entityId: string,
  action: "upsert" | "delete",
  payload: any,
  version = Date.now()
) {
  return withQueueLock(async () => {
    const q = await loadSyncQueue();

    const next: SyncOperation = {
      id: `op_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      entity,
      entityId,
      action,
      payload,
      version,
      createdAt: new Date().toISOString(),
      attempts: 0,
    };

    const filtered = q.filter(
      (x) => !(x.entity === entity && x.entityId === entityId)
    );

    await saveSyncQueue([...filtered, next]);

    return next;
  });
}

export async function removeSyncOperation(id: string) {
  return withQueueLock(async () => {
    const q = await loadSyncQueue();
    await saveSyncQueue(q.filter((x) => x.id !== id));
  });
}

export async function updateSyncOperation(id: string, patch: Partial<SyncOperation>) {
  return withQueueLock(async () => {
    const q = await loadSyncQueue();
    await saveSyncQueue(q.map((x) => (x.id === id ? { ...x, ...patch } : x)));
  });
}

export function chooseLatest<T extends { version?: number; updated_at?: string; updatedAt?: string }>(
  local: T,
  remote: T
) {
  const lv = Number(local.version || new Date(local.updatedAt || local.updated_at || 0).getTime());
  const rv = Number(remote.version || new Date(remote.updatedAt || remote.updated_at || 0).getTime());
  return lv >= rv ? local : remote;
}
