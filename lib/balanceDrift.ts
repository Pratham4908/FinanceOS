import { applyTransactionToAccounts, round2 } from "./finance";
import { createId } from "./id";
import { getPrivateStorageKey, getPrivateStorageUserId } from "./privateStorage";
import { readSecureLedger, writeSecureLedger } from "./secureLedgerStorage";
import { Account, Transaction } from "./types";

const BALANCE_DRIFT_KEY = "financeos_balance_drift_alerts_v1";
const MAX_DRIFT_ALERTS = 50;
const MIN_DRIFT_AMOUNT = 1;
const SUPPORTED_DRIFT_ACCOUNT_TYPES = new Set<Account["type"]>(["bank", "wallet"]);

export type BalanceDriftDirection = "missing_expense" | "missing_income";

export interface BalanceDriftAlert {
  id: string;
  accountId: string;
  accountName: string;
  currency: string;
  expectedBalance: number;
  reportedAvailableBalance: number;
  gapAmount: number;
  direction: BalanceDriftDirection;
  triggerTransactionId: string;
  triggerMerchant?: string;
  triggerReferenceNo?: string;
  detectedAt: string;
}

function scopedDriftKey(): string {
  return getPrivateStorageKey(BALANCE_DRIFT_KEY);
}

/**
 * Evaluates whether a bank-reported `availableBalance` diverges from the
 * expected post-transaction balance on that account (indicating missed SMS/alerts).
 */
export function evaluateBalanceDrift(params: {
  accountBefore: Account;
  savedTransaction: Transaction;
  reportedAvailableBalance?: number;
  currency?: string;
  hadPriorAccountTransactions: boolean;
  triggerReferenceNo?: string;
}): BalanceDriftAlert | null {
  const {
    accountBefore,
    savedTransaction,
    reportedAvailableBalance,
    currency = "INR",
    hadPriorAccountTransactions,
    triggerReferenceNo,
  } = params;

  if (
    reportedAvailableBalance === undefined ||
    !Number.isFinite(reportedAvailableBalance) ||
    !SUPPORTED_DRIFT_ACCOUNT_TYPES.has(accountBefore.type)
  ) {
    return null;
  }

  // Avoid false alerts on brand-new uninitialized Rs 0 accounts receiving their very first SMS.
  if (Math.abs(accountBefore.balance) < 0.01 && !hadPriorAccountTransactions) {
    return null;
  }

  const [accountAfter] = applyTransactionToAccounts([accountBefore], savedTransaction);
  const expectedBalance = round2(accountAfter?.balance ?? accountBefore.balance);
  const reported = round2(reportedAvailableBalance);
  const delta = round2(reported - expectedBalance);

  if (Math.abs(delta) < MIN_DRIFT_AMOUNT) {
    return null;
  }

  return {
    id: createId(),
    accountId: accountBefore.id,
    accountName: accountBefore.name,
    currency,
    expectedBalance,
    reportedAvailableBalance: reported,
    gapAmount: Math.abs(delta),
    direction: delta < 0 ? "missing_expense" : "missing_income",
    triggerTransactionId: savedTransaction.id,
    triggerMerchant: savedTransaction.merchant,
    triggerReferenceNo,
    detectedAt: new Date().toISOString(),
  };
}

export async function getBalanceDriftAlerts(): Promise<BalanceDriftAlert[]> {
  const key = scopedDriftKey();
  try {
    let { data } = await readSecureLedger<BalanceDriftAlert[]>(key);
    if (!Array.isArray(data) && getPrivateStorageUserId() === null) {
      data = (await readSecureLedger<BalanceDriftAlert[]>(BALANCE_DRIFT_KEY)).data;
    }
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

async function saveBalanceDriftAlerts(alerts: BalanceDriftAlert[]): Promise<void> {
  await writeSecureLedger(scopedDriftKey(), alerts.slice(0, MAX_DRIFT_ALERTS));
}

export async function recordBalanceDriftIfNeeded(params: {
  accountBefore: Account;
  savedTransaction: Transaction;
  reportedAvailableBalance?: number;
  currency?: string;
  hadPriorAccountTransactions: boolean;
  triggerReferenceNo?: string;
}): Promise<BalanceDriftAlert | null> {
  const candidate = evaluateBalanceDrift(params);
  if (!candidate) return null;

  const existing = await getBalanceDriftAlerts();
  const sixHoursMs = 6 * 60 * 60 * 1000;
  const candidateMs = new Date(candidate.detectedAt).getTime();

  const duplicate = existing.some(
    (entry) =>
      entry.accountId === candidate.accountId &&
      entry.reportedAvailableBalance === candidate.reportedAvailableBalance &&
      entry.gapAmount === candidate.gapAmount &&
      Math.abs(candidateMs - new Date(entry.detectedAt).getTime()) < sixHoursMs
  );
  if (duplicate) return null;

  // Replace stale older pending drift alert for the same account since this newer SMS carries fresher balance truth.
  const withoutOlderSameAccount = existing.filter((entry) => entry.accountId !== candidate.accountId);
  await saveBalanceDriftAlerts([candidate, ...withoutOlderSameAccount]);
  return candidate;
}

export async function resolveBalanceDriftAlert(
  alertId: string,
  action: "record_missing" | "adjust_only" | "dismiss",
  options?: { merchant?: string; category?: string; note?: string }
): Promise<{ ok: boolean; transactionId?: string }> {
  const existing = await getBalanceDriftAlerts();
  const target = existing.find((entry) => entry.id === alertId);
  if (!target) return { ok: false };

  const remaining = existing.filter((entry) => entry.id !== alertId);

  if (action === "dismiss") {
    await saveBalanceDriftAlerts(remaining);
    return { ok: true };
  }

  // Lazy import prevents circular initialization order issues with lib/store.ts.
  const { useFinanceStore } = require("./store") as typeof import("./store");
  const store = useFinanceStore.getState();
  const account = store.accounts.find((entry) => entry.id === target.accountId);
  if (!account) {
    return { ok: false };
  }

  // An old bank balance cannot safely replace a balance that has since changed.
  // Keep the alert available for manual reconciliation.
  if (Math.abs(round2(account.balance - target.expectedBalance)) >= 0.01) {
    return { ok: false };
  }

  if (action === "adjust_only") {
    store.updateAccount(account.id, { balance: target.reportedAvailableBalance });
    await saveBalanceDriftAlerts(remaining);
    return { ok: true };
  }

  const isExpense = target.direction === "missing_expense";
  const txn: Transaction = {
    id: createId(),
    accountId: account.id,
    amount: target.gapAmount,
    type: isExpense ? "expense" : "income",
    category: options?.category?.trim() || (isExpense ? "Other" : "Other"),
    merchant: options?.merchant?.trim() || (isExpense ? "Missed SMS Spend" : "Missed SMS Credit"),
    note:
      options?.note?.trim() ||
      `Detected from Avl Bal gap (${target.currency === "INR" ? "₹" : `${target.currency} `}${target.reportedAvailableBalance.toLocaleString("en-IN")})`,
    paymentMethod: "Bank Transfer",
    date: target.detectedAt,
    source: "sync",
    externalId: `balance-drift:${target.id}`,
    tags: ["balance_drift_recovery"],
  };

  await store.addTransaction(txn);
  const saved = useFinanceStore.getState().transactions.some((entry) => entry.id === txn.id);
  if (!saved) return { ok: false };

  await saveBalanceDriftAlerts(remaining);
  return { ok: true, transactionId: txn.id };
}

export async function clearBalanceDriftAlerts(): Promise<void> {
  await saveBalanceDriftAlerts([]);
}
