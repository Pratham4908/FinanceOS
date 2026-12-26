import { pullAll } from "./cloud";
import { applyTransactionToAccounts } from "./finance";
import { getPrivateStorageUserId } from "./privateStorage";
import { persistCurrentStoreState, useFinanceStore, waitForPendingBackupSync } from "./store";
import { hasPendingBackupUpload, queueBackupUpload, setPendingBackupUpload } from "./backupSync";
import { processSyncQueue } from "./syncEngine";
import { chooseLatest, enqueueSyncBatch, loadSyncQueue, loadDeadLetterSyncQueue } from "./syncQueue";
import {
  normalizeAccount,
  normalizeAsset,
  normalizeBudget,
  normalizeDocument,
  normalizeFixedDeposit,
  normalizeGoal,
  normalizeHolding,
  normalizeInvestmentTransaction,
  normalizeLiability,
  normalizeRecurring,
  normalizeSavingsSweep,
  normalizeTransaction,
} from "./normalize";
import {
  buildCloudToLocalAccountIdMap,
  reconcileAccounts,
  reconcileTransactions,
} from "./reconcile";

export type SyncResult = {
  ok: boolean;
  message: string;
  processed?: number;
  failed?: number;
  offline?: boolean;
};

let inFlightSyncNow: Promise<SyncResult> | null = null;

function mergeLatestById<T extends { id: string; isDeleted?: boolean }>(
  local: T[],
  remote: T[],
  pendingEditIds?: Set<string>,
  pendingDeleteIds?: Set<string>,
): T[] {
  const map = new Map<string, T>();
  for (const item of remote) {
    if (!item?.id) continue;
    const key = String(item.id);
    if (pendingDeleteIds?.has(key)) continue;
    map.set(key, item);
  }
  for (const item of local) {
    if (!item?.id) continue;
    const key = String(item.id);
    if (pendingDeleteIds?.has(key)) continue;
    const existing = map.get(key);
    if (!existing) {
      if (!item.isDeleted) map.set(key, item);
    } else if (pendingEditIds?.has(key)) {
      map.set(key, item);
    } else {
      const winner = chooseLatest(item as any, existing as any) as T;
      map.set(key, winner);
    }
  }
  return [...map.values()].filter((item) => !item.isDeleted);
}

async function runSyncNowInternal(): Promise<SyncResult> {
  const initialUserId = getPrivateStorageUserId();
  try {
    await waitForPendingBackupSync();
    if (await hasPendingBackupUpload()) await queueBackupUpload(useFinanceStore.getState());
    const queued = await processSyncQueue();
    if (queued.offline) {
      return {
        ok: false,
        message: "You are offline. Changes remain queued and will retry later.",
        offline: true,
      };
    }
    if (queued.failed > 0) {
      return {
        ok: false,
        failed: queued.failed,
        message: "Some changes could not be uploaded. Local changes remain queued for retry.",
      };
    }
    const deadLetters = await loadDeadLetterSyncQueue();
    if (deadLetters.length) {
      return { ok: false, failed: deadLetters.length, message: "Some changes need review before sync can finish." };
    }
    if (await hasPendingBackupUpload()) await setPendingBackupUpload(false);

    if (getPrivateStorageUserId() !== initialUserId) {
      return { ok: false, message: "Session changed during sync." };
    }

    const cloud = await pullAll();
    if (!cloud) {
      return { ok: false, message: "Sign in to sync your Finance OS data." };
    }

    if (getPrivateStorageUserId() !== initialUserId) {
      return { ok: false, message: "Session changed during sync." };
    }

    const pendingOps = await loadSyncQueue().catch(() => []);
    const state = useFinanceStore.getState();
    const pendingEditByEntity = new Map<string, Set<string>>();
    const pendingDeleteByEntity = new Map<string, Set<string>>();
    for (const op of pendingOps) {
      const eKey = String(op.entity || "").toLowerCase();
      const targetMap = op.action === "delete" ? pendingDeleteByEntity : pendingEditByEntity;
      let set = targetMap.get(eKey);
      if (!set) {
        set = new Set<string>();
        targetMap.set(eKey, set);
      }
      set.add(String(op.entityId));
    }

    const pendingAccEdits = pendingEditByEntity.get("accounts");
    const pendingAccDeletes = pendingDeleteByEntity.get("accounts");
    const pendingTxEdits = pendingEditByEntity.get("transactions");
    const pendingTxDeletes = pendingDeleteByEntity.get("transactions");

    const allCloudAccountsNormalized = (cloud.accounts || []).map(normalizeAccount);
    const deletedCloudAccIds = new Set(
      allCloudAccountsNormalized.filter((a: any) => a.isDeleted).map((a: any) => String(a.id))
    );
    const cloudAccountsNormalized = allCloudAccountsNormalized.filter((a: any) => !a.isDeleted);
    const archivedCloud = cloudAccountsNormalized.filter((a: any) => a.archived);
    const activeCloud = cloudAccountsNormalized.filter((a: any) => !a.archived);
    const archivedIds = new Set((state.archivedAccounts || []).map((a) => String(a.id)));

    const activeCloudFiltered = activeCloud.filter(
      (a: any) => !archivedIds.has(String(a.id))
    );
    const cloudToLocalAccountId = buildCloudToLocalAccountIdMap(
      [...state.accounts, ...(state.archivedAccounts || [])],
      cloudAccountsNormalized
    );

    const allCloudTxNormalized = (cloud.transactions || []).map(normalizeTransaction);
    const deletedCloudTxIds = new Set(
      allCloudTxNormalized.filter((t: any) => t.isDeleted).map((t: any) => String(t.id))
    );
    const localTxsFiltered: typeof state.transactions = [];
    let localAccountsAdjusted = state.accounts.filter((a) => !deletedCloudAccIds.has(String(a.id)));
    let localArchivedAdjusted = (state.archivedAccounts || []).filter((a) => !deletedCloudAccIds.has(String(a.id)));
    for (const lt of state.transactions) {
      if (deletedCloudTxIds.has(String(lt.id)) && !pendingTxEdits?.has(String(lt.id))) {
        localAccountsAdjusted = applyTransactionToAccounts(localAccountsAdjusted, lt, -1);
        localArchivedAdjusted = applyTransactionToAccounts(localArchivedAdjusted, lt, -1);
      } else {
        localTxsFiltered.push(lt);
      }
    }

    const activeCloudTransactions = allCloudTxNormalized.filter((t: any) => !t.isDeleted);

    const txResult = reconcileTransactions(
      localTxsFiltered,
      activeCloudTransactions,
      cloudToLocalAccountId,
      {
        pendingEditIds: pendingTxEdits,
        pendingDeleteIds: pendingTxDeletes,
      }
    );
    const preserveBalanceIds = new Set<string>();
    for (const lt of txResult.localOnly) {
      if (lt.accountId) preserveBalanceIds.add(String(lt.accountId));
      if (lt.destinationAccountId) preserveBalanceIds.add(String(lt.destinationAccountId));
    }

    const next = {
      accounts: reconcileAccounts(localAccountsAdjusted, activeCloudFiltered, {
        preserveBalanceIds,
        pendingAccountIds: pendingAccEdits,
        pendingDeleteIds: pendingAccDeletes,
      }),
      archivedAccounts: mergeLatestById(
        localArchivedAdjusted,
        archivedCloud,
        pendingAccEdits,
        pendingAccDeletes
      ),
      transactions: txResult.transactions,
      assets: mergeLatestById(
        state.assets,
        (cloud.assets || []).map(normalizeAsset),
        pendingEditByEntity.get("assets"),
        pendingDeleteByEntity.get("assets")
      ),
      liabilities: mergeLatestById(
        state.liabilities,
        (cloud.liabilities || []).map(normalizeLiability),
        pendingEditByEntity.get("liabilities"),
        pendingDeleteByEntity.get("liabilities")
      ),
      goals: mergeLatestById(
        state.goals,
        (cloud.goals || []).map(normalizeGoal),
        pendingEditByEntity.get("goals"),
        pendingDeleteByEntity.get("goals")
      ),
      budgets: mergeLatestById(
        state.budgets,
        (cloud.budgets || []).map(normalizeBudget),
        pendingEditByEntity.get("budgets"),
        pendingDeleteByEntity.get("budgets")
      ),
      holdings: mergeLatestById(
        state.holdings,
        (cloud.holdings || []).map(normalizeHolding),
        pendingEditByEntity.get("holdings"),
        pendingDeleteByEntity.get("holdings")
      ),
      recurring: mergeLatestById(
        state.recurring,
        (cloud.recurring || []).map(normalizeRecurring),
        pendingEditByEntity.get("recurring"),
        pendingDeleteByEntity.get("recurring")
      ),
      investmentTransactions: mergeLatestById(
        state.investmentTransactions || [],
        (cloud.investmentTransactions || []).map(normalizeInvestmentTransaction),
        pendingEditByEntity.get("investmenttransactions"),
        pendingDeleteByEntity.get("investmenttransactions")
      ),
      fixedDeposits: mergeLatestById(
        state.fixedDeposits || [],
        (cloud.fixedDeposits || []).map(normalizeFixedDeposit),
        pendingEditByEntity.get("fixeddeposits"),
        pendingDeleteByEntity.get("fixeddeposits")
      ),
      savingsSweeps: mergeLatestById(
        state.savingsSweeps || [],
        (cloud.savingsSweeps || []).map(normalizeSavingsSweep),
        pendingEditByEntity.get("savingssweeps"),
        pendingDeleteByEntity.get("savingssweeps")
      ),
      documents: mergeLatestById(
        state.documents || [],
        (cloud.documents || []).map(normalizeDocument),
        pendingEditByEntity.get("documents"),
        pendingDeleteByEntity.get("documents")
      ),
      ...(typeof cloud.userPreferences?.hide_balances === "boolean"
        ? { hideBalances: cloud.userPreferences.hide_balances }
        : {}),
    };

    if (getPrivateStorageUserId() !== initialUserId) {
      return { ok: false, message: "Session changed during sync." };
    }

    useFinanceStore.setState(next);
    await persistCurrentStoreState();
    // Upload only records absent from the cloud. Re-uploading the entire
    // snapshot can overwrite edits made on another device after the pull.
    const accountLocalIds = new Set(cloudToLocalAccountId.values());
    const groups = [
      ["accounts", next.accounts, cloud.accounts || []],
      ["accounts", next.archivedAccounts, cloud.accounts || []],
      ["assets", next.assets, cloud.assets || []],
      ["liabilities", next.liabilities, cloud.liabilities || []],
      ["goals", next.goals, cloud.goals || []],
      ["budgets", next.budgets, cloud.budgets || []],
      ["holdings", next.holdings, cloud.holdings || []],
      ["recurring", next.recurring, cloud.recurring || []],
      ["investment_transactions", next.investmentTransactions, cloud.investmentTransactions || []],
      ["fixed_deposits", next.fixedDeposits, cloud.fixedDeposits || []],
      ["savings_sweeps", next.savingsSweeps, cloud.savingsSweeps || []],
      ["documents", next.documents, cloud.documents || []],
    ] as const;
    const uploads: Array<{entity: string; entityId: string; payload: unknown}> = [];
    for (const [entity, localRows, remoteRows] of groups) {
      const remoteIds = new Set(remoteRows.map((row: any) => String(row.id)));
      const latest = useFinanceStore.getState();
      const liveRows = entity === "investment_transactions" ? latest.investmentTransactions :
        entity === "fixed_deposits" ? latest.fixedDeposits :
        entity === "savings_sweeps" ? latest.savingsSweeps :
        entity === "accounts" ? [...latest.accounts, ...latest.archivedAccounts] :
        latest[entity];
      const liveById = new Map((liveRows || []).map((item: any) => [String(item.id), item]));
      for (const row of localRows || []) {
        if (remoteIds.has(String(row.id)) || (entity === "accounts" && accountLocalIds.has(String(row.id)))) continue;
        const live = liveById.get(String(row.id));
        if (live && !pendingEditByEntity.get(entity)?.has(String(row.id)) && !pendingDeleteByEntity.get(entity)?.has(String(row.id))) {
          uploads.push({entity, entityId:String(row.id), payload:live});
        }
      }
    }
    const liveTransactions = new Map(useFinanceStore.getState().transactions.map(item => [item.id, item]));
    for (const row of txResult.localOnly) {
      const live = liveTransactions.get(row.id);
      if (live && !pendingTxEdits?.has(String(row.id))) {
        uploads.push({entity:"transactions", entityId:String(row.id), payload:live});
      }
    }
    if (uploads.length) await enqueueSyncBatch(uploads);
    const uploaded = await processSyncQueue();
    if (uploaded.offline || uploaded.failed) {
      return { ok: false, failed: uploaded.failed, offline: uploaded.offline, message: "Local changes remain queued for retry." };
    }

    return {
      ok: queued.failed === 0,
      message: queued.failed
        ? `Sync completed with ${queued.failed} queued item(s) still retrying.`
        : "Sync completed.",
      processed: queued.processed,
      failed: queued.failed,
    };
  } catch {
    return {
      ok: false,
      message: "Cloud sync failed. Your local records remain available.",
    };
  }
}

export async function syncNow(): Promise<SyncResult> {
  if (inFlightSyncNow) return inFlightSyncNow;
  inFlightSyncNow = runSyncNowInternal().finally(() => {
    inFlightSyncNow = null;
  });
  return inFlightSyncNow;
}
