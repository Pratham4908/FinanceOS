import AsyncStorage from "@react-native-async-storage/async-storage";
import { createId } from "./id";
import { getPrivateStorageKey } from "./privateStorage";
import {
  isEncryptedLedgerEnvelope,
  readSecureLedger,
  writeSecureLedger,
} from "./secureLedgerStorage";

const KEY = "finance-os-sync-queue-v1";
const DEAD_LETTER_KEY = "finance-os-sync-dead-letter-v1";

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

export type DeadLetterSyncOperation = SyncOperation & {
  quarantinedAt: string;
  reason: string;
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
    const [q, dead] = await Promise.all([loadSyncQueue(), loadDeadLetterSyncQueue()]);
    return q.length + dead.length;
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

export async function clearSyncQueue() {
  return withQueueLock(async () => {
    await saveSyncQueue([]);
  });
}

export async function loadDeadLetterSyncQueue(): Promise<DeadLetterSyncOperation[]> {
  try {
    const { data } = await readSecureLedger<DeadLetterSyncOperation[]>(
      getPrivateStorageKey(DEAD_LETTER_KEY)
    );
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

export async function enqueueDeadLetterSync(op: SyncOperation, reason: string): Promise<void> {
  return withQueueLock(async () => {
    const current = await loadDeadLetterSyncQueue();
    const entry: DeadLetterSyncOperation = {
      ...op,
      quarantinedAt: new Date().toISOString(),
      reason,
    };
    const next = [...current.filter((x) => x.id !== op.id), entry].slice(-200);
    await writeSecureLedger(getPrivateStorageKey(DEAD_LETTER_KEY), next);
  });
}

export async function clearDeadLetterSyncQueue(): Promise<void> {
  return withQueueLock(async () => {
    await writeSecureLedger(getPrivateStorageKey(DEAD_LETTER_KEY), []);
  });
}

export async function resolveDeadLetterSync(id: string, retry: boolean): Promise<boolean> {
  return withQueueLock(async () => {
    const dead = await loadDeadLetterSyncQueue();
    const entry = dead.find(item => item.id === id);
    if (!entry) return false;
    if (retry) {
      const queue = await loadSyncQueue();
      if (queue.some(item => item.entity === entry.entity && item.entityId === entry.entityId)) return false;
      const { quarantinedAt: _date, reason: _reason, ...operation } = entry;
      await saveSyncQueue([...queue, { ...operation, attempts: 0, lastError: undefined }]);
    }
    await writeSecureLedger(getPrivateStorageKey(DEAD_LETTER_KEY), dead.filter(item => item.id !== id));
    return true;
  });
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

export async function enqueueSyncBatch(
  rows: Array<{ entity: string; entityId: string; payload: unknown }>
): Promise<void> {
  await withQueueLock(async () => {
    const queue = await loadSyncQueue();
    const present = new Set(queue.map(op => `${op.entity}:${op.entityId}`));
    const additions: SyncOperation[] = [];
    for (const row of rows) {
      const key = `${row.entity}:${row.entityId}`;
      if (present.has(key)) continue;
      present.add(key);
      additions.push({
        id: `op_${createId()}`, entity: row.entity, entityId: row.entityId,
        action: "upsert", payload: row.payload, version: Date.now(),
        createdAt: new Date().toISOString(), attempts: 0,
      });
    }
    await saveSyncQueue([...queue, ...additions]);
  });
}

export async function removeSyncOperation(id: string) {
  return withQueueLock(async () => {
    const q = await loadSyncQueue();
    await saveSyncQueue(q.filter((x) => x.id !== id));
  });
}

export async function removeSyncOperations(ids: string[]): Promise<void> {
  const completed = new Set(ids);
  await withQueueLock(async () => {
    const queue = await loadSyncQueue();
    await saveSyncQueue(queue.filter(item => !completed.has(item.id)));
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
    clientVersion?: number;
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
    if (item.clientVersion !== undefined && item.clientVersion !== null) {
      const n = Number(item.clientVersion);
      if (Number.isFinite(n)) return n;
    }
    return toTs(item.updatedAt || item.updated_at);
  };
  const lv = resolveVersion(local);
  const rv = resolveVersion(remote);
  return lv >= rv ? local : remote;
}
