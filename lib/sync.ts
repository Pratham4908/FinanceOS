import { pullAll, replaceCloudSnapshot } from "./cloud";
import { useFinanceStore } from "./store";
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
import { reconcileAccounts } from "./reconcile";

export type SyncResult = {
  ok: boolean;
  message: string;
  processed?: number;
  failed?: number;
  offline?: boolean;
};

function mergeLatestById<T extends { id: string; isDeleted?: boolean }>(
  local: T[],
  remote: T[],
): T[] {
  const map = new Map<string, T>();
  for (const item of remote) {
    if (!item?.id || item.isDeleted) continue;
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
      if (winner.isDeleted) map.delete(key);
      else map.set(key, winner);
    }
  }
  return [...map.values()];
}

export async function syncNow(): Promise<SyncResult> {
  try {
    const queued = await processSyncQueue();
    if (queued.offline) {
      return {
        ok: false,
        message: "You are offline. Changes remain queued and will retry later.",
        offline: true,
      };
    }

    const cloud = await pullAll();
    if (!cloud) {
      return { ok: false, message: "Sign in to sync your Finance OS data." };
    }

    const state = useFinanceStore.getState();
    const cloudAccountsNormalized = (cloud.accounts || []).map(normalizeAccount);
    const archivedCloud = cloudAccountsNormalized.filter((a: any) => a.archived);
    const activeCloud = cloudAccountsNormalized.filter((a: any) => !a.archived);
    const archivedIds = new Set((state.archivedAccounts || []).map((a) => String(a.id)));

    const next = {
      accounts: reconcileAccounts(
        state.accounts,
        activeCloud.filter((a: any) => !archivedIds.has(String(a.id)))
      ),
      archivedAccounts: mergeLatestById(state.archivedAccounts || [], archivedCloud),
      transactions: mergeLatestById(
        state.transactions,
        (cloud.transactions || []).map(normalizeTransaction)
      ),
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
    };

    useFinanceStore.setState(next);
    const latest = useFinanceStore.getState();
    await replaceCloudSnapshot(latest);

    return {
      ok: true,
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
