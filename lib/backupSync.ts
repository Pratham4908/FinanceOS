import AsyncStorage from "@react-native-async-storage/async-storage";
import { getPrivateStorageKey } from "./privateStorage";
import { enqueueSyncBatch } from "./syncQueue";
import type { State } from "./storeModules/types";

const KEY = "financeos_pending_backup_upload_v1";

export async function hasPendingBackupUpload(): Promise<boolean> {
  return Boolean(await AsyncStorage.getItem(getPrivateStorageKey(KEY)));
}

export async function queueBackupUpload(state: State): Promise<void> {
  const key = getPrivateStorageKey(KEY);
  if ((await AsyncStorage.getItem(key)) !== "1") return;
  const groups = [
    ["accounts", [...state.accounts, ...state.archivedAccounts]],
    ["transactions", state.transactions], ["assets", state.assets],
    ["liabilities", state.liabilities], ["goals", state.goals],
    ["budgets", state.budgets], ["holdings", state.holdings],
    ["recurring", state.recurring], ["investment_transactions", state.investmentTransactions],
    ["fixed_deposits", state.fixedDeposits], ["savings_sweeps", state.savingsSweeps],
    ["documents", state.documents],
  ] as const;
  await enqueueSyncBatch(groups.flatMap(([entity, rows]) =>
    rows.map(row => ({ entity, entityId: row.id, payload: row }))
  ));
  await AsyncStorage.setItem(key, "2");
}

export async function setPendingBackupUpload(pending: boolean): Promise<void> {
  const key = getPrivateStorageKey(KEY);
  if (pending) await AsyncStorage.setItem(key, "1");
  else await AsyncStorage.removeItem(key);
}
