import AsyncStorage from "@react-native-async-storage/async-storage";
import { createId } from "./id";
import { getPrivateStorageKey } from "./privateStorage";
import {
  isEncryptedLedgerEnvelope,
  readSecureLedger,
  writeSecureLedger,
} from "./secureLedgerStorage";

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
  const raw = await AsyncStorage.getItem(storageKey);
  if (!raw) return [];

  if (isEncryptedLedgerEnvelope(raw)) {
    const { data } = await readSecureLedger<SyncOperation[]>(storageKey);
    return Array.isArray(data) ? data : [];
  }

  try {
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

export async function getSyncQueuePendingCount(): Promise<number> {
  try {
    const q = await loadSyncQueue();
    return q.length;
  } catch {
    return 0;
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
      id: `op_${createId()}`,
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

export function chooseLatest<
  T extends {
    version?: number;
    client_version?: number;
    updated_at?: string;
    updatedAt?: string;
  }
>(local: T, remote: T) {
  const toTs = (raw: unknown): number => {
    const ms = new Date((raw as string | number) || 0).getTime();
    return Number.isFinite(ms) ? ms : 0;
  };
  const resolveVersion = (item: T): number => {
    if (item.version !== undefined && item.version !== null) {
      const n = Number(item.version);
      if (Number.isFinite(n)) return n;
    }
    if (item.client_version !== undefined && item.client_version !== null) {
      const n = Number(item.client_version);
      if (Number.isFinite(n)) return n;
    }
    return toTs(item.updatedAt || item.updated_at);
  };
  const lv = resolveVersion(local);
  const rv = resolveVersion(remote);
  return lv >= rv ? local : remote;
}
