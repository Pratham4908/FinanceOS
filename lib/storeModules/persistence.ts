import { AlertPreferences } from "../alerts";
import { saveAccount, setCloudUserScope } from "../cloud";
import { logger } from "../logger";
import { getPrivateStorageKey, setPrivateStorageUserId } from "../privateStorage";
import { readSecureLedger, writeSecureLedger } from "../secureLedgerStorage";
import { enqueueSync } from "../syncQueue";
import { Account } from "../types";
import { State } from "./types";

let activeUserId: string | null = null;

export const setActiveUserId = (uid: string | null) => {
  activeUserId = uid;
  setPrivateStorageUserId(uid);
  setCloudUserScope(uid);
};

export const getActiveUserId = () => activeUserId;

export const getStorageKey = (uid?: string | null) => {
  const id = uid !== undefined ? uid : activeUserId;
  return id ? `finance-os-data:${id}` : "finance-os-data";
};

export const getHiddenAccountBalancesKey = () =>
  `financeos_hidden_account_balances:${activeUserId || "local"}`;

export const persistState = async (s: State) =>
  writeSecureLedger(getStorageKey(), {
    accounts: s.accounts,
    archivedAccounts: s.archivedAccounts || [],
    transactions: s.transactions,
    assets: s.assets,
    liabilities: s.liabilities,
    goals: s.goals,
    budgets: s.budgets,
    snapshots: s.snapshots,
    holdings: s.holdings,
    recurring: s.recurring,
    investmentTransactions: s.investmentTransactions,
    documents: s.documents,
    alerts: s.alerts,
    fixedDeposits: s.fixedDeposits || [],
    savingsSweeps: s.savingsSweeps || [],
    savingsSweepSourceAccountId: s.savingsSweepSourceAccountId || null,
    savingsSweepDestinationAccountId: s.savingsSweepDestinationAccountId || null,
    savingsSweepEnabledFromMonth: s.savingsSweepEnabledFromMonth || null,
    themeMode: s.themeMode,
    hideBalances: s.hideBalances,
    isPremium: s.isPremium,
    subscriptionTier: s.subscriptionTier,
    subscriptionExpiry: s.subscriptionExpiry,
    lastAutoSyncTime: s.lastAutoSyncTime,
    hasCompletedOnboarding: s.hasCompletedOnboarding,
  });

export const patchById = <T extends { id: string }>(xs: T[], id: string, p: Partial<T>) =>
  xs.map((x) => (x.id === id ? { ...x, ...p } : x));

export function enqueueOfflineSync(
  entity: string,
  entityId: string,
  action: "upsert" | "delete",
  payload: any
) {
  void enqueueSync(entity, entityId, action, payload).catch(() => {
    logger.warn("Offline sync enqueue failed");
  });
}

export async function readAlertPrefs(): Promise<AlertPreferences | undefined> {
  try {
    const scopedKey = getPrivateStorageKey("financeos_alert_prefs_v1");
    let { data } = await readSecureLedger<Record<string, boolean>>(scopedKey);
    if (!data && activeUserId === null) {
      data = (await readSecureLedger<Record<string, boolean>>("financeos_alert_prefs_v1")).data;
    }
    if (!data || typeof data !== "object") return undefined;
    return {
      budget: data.budgetAlerts !== false,
      largeTx: data.anomalyAlerts !== false,
      recurringDue: data.recurringReminders !== false,
      lowBalance: data.lowBalanceAlerts !== false,
      goalDeadline: data.goalAlerts !== false,
      topCategory: data.topCategoryAlerts !== false,
    };
  } catch {
    return undefined;
  }
}

export const withoutArchivedCloudAccounts = (cloudAccounts: Account[], archivedAccounts: Account[]) => {
  const archivedIds = new Set(archivedAccounts.map((account) => String(account.id)));
  const archivedIdentity = new Set(
    archivedAccounts.map((account) =>
      [
        String(account.name || "").trim().toLowerCase(),
        String(account.institution || "").trim().toLowerCase(),
        account.type,
      ].join("|")
    )
  );
  return cloudAccounts.filter(
    (account) =>
      !archivedIds.has(String(account.id)) &&
      !archivedIdentity.has(
        [
          String(account.name || "").trim().toLowerCase(),
          String(account.institution || "").trim().toLowerCase(),
          account.type,
        ].join("|")
      )
  );
};

export const saveChangedAccounts = (before: Account[], after: Account[]) => {
  const beforeById = new Map(before.map((a) => [a.id, a]));
  for (const account of after) {
    const old = beforeById.get(account.id);
    if (old && old.balance !== account.balance) {
      void saveAccount(account).catch(() => {
        logger.warn("Cloud account balance save failed");
        enqueueOfflineSync("accounts", account.id, "upsert", account);
      });
    }
  }
};
