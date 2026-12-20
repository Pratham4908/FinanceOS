import { pullAll, replaceCloudSnapshot } from "./cloud";
import { getPrivateStorageUserId } from "./privateStorage";
import { persistCurrentStoreState, useFinanceStore } from "./store";
import { processSyncQueue } from "./syncEngine";
import { chooseLatest } from "./syncQueue";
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
): T[] {
  const map = new Map<string, T>();
  for (const item of remote) {
    if (!item?.id) continue;
    map.set(String(item.id), item);
  }
  for (const item of local) {
    if (!item?.id) continue;
    const key = String(item.id);
    const existing = map.get(key);
    if (!existing) {
      if (!item.isDeleted) map.set(key, item);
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
    const queued = await processSyncQueue();
    if (queued.offline) {
      return {
        ok: false,
        message: "You are offline. Changes remain queued and will retry later.",
        offline: true,
      };
    }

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

    const state = useFinanceStore.getState();
    const cloudAccountsNormalized = (cloud.accounts || [])
      .map(normalizeAccount)
      .filter((a: any) => !a.isDeleted);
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

    const activeCloudTransactions = (cloud.transactions || [])
      .map(normalizeTransaction)
      .filter((t: any) => !t.isDeleted);

    const txResult = reconcileTransactions(
      state.transactions,
      activeCloudTransactions,
      cloudToLocalAccountId
    );
    const preserveBalanceIds = new Set<string>();
    for (const lt of txResult.localOnly) {
      if (lt.accountId) preserveBalanceIds.add(String(lt.accountId));
      if (lt.destinationAccountId) preserveBalanceIds.add(String(lt.destinationAccountId));
    }

    const next = {
      accounts: reconcileAccounts(state.accounts, activeCloudFiltered, {
        preserveBalanceIds,
      }),
      archivedAccounts: mergeLatestById(state.archivedAccounts || [], archivedCloud),
      transactions: txResult.transactions,
      assets: mergeLatestById(state.assets, (cloud.assets || []).map(normalizeAsset)),
      liabilities: mergeLatestById(
        state.liabilities,
        (cloud.liabilities || []).map(normalizeLiability)
      ),
      goals: mergeLatestById(state.goals, (cloud.goals || []).map(normalizeGoal)),
      budgets: mergeLatestById(state.budgets, (cloud.budgets || []).map(normalizeBudget)),
      holdings: mergeLatestById(state.holdings, (cloud.holdings || []).map(normalizeHolding)),
      recurring: mergeLatestById(
        state.recurring,
        (cloud.recurring || []).map(normalizeRecurring)
      ),
      investmentTransactions: mergeLatestById(
        state.investmentTransactions || [],
        (cloud.investmentTransactions || []).map(normalizeInvestmentTransaction)
      ),
      fixedDeposits: mergeLatestById(
        state.fixedDeposits || [],
        (cloud.fixedDeposits || []).map(normalizeFixedDeposit)
      ),
      savingsSweeps: mergeLatestById(
        state.savingsSweeps || [],
        (cloud.savingsSweeps || []).map(normalizeSavingsSweep)
      ),
      documents: mergeLatestById(
        state.documents || [],
        (cloud.documents || []).map(normalizeDocument)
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
    const latest = useFinanceStore.getState();
    await replaceCloudSnapshot(latest);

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
