import { getPrivateStorageUserId } from "./privateStorage";
import { logger } from "./logger";
import {
  enqueueDeadLetterSync,
  loadSyncQueue,
  removeSyncOperations,
  SyncOperation,
  updateSyncOperation,
} from "./syncQueue";
import { supabase } from "./supabase";
import { rememberExternalId } from "./idempotency";
import {
  deleteAccount as deleteCloudAccount,
  deleteAsset as deleteCloudAsset,
  deleteBudget as deleteCloudBudget,
  deleteDocument as deleteCloudDocument,
  deleteFixedDeposit as deleteCloudFixedDeposit,
  deleteGoal as deleteCloudGoal,
  deleteHolding as deleteCloudHolding,
  deleteInvestmentTransaction as deleteCloudInvestmentTransaction,
  deleteLiability as deleteCloudLiability,
  deleteRecurring as deleteCloudRecurring,
  deleteSavingsSweep as deleteCloudSavingsSweep,
  deleteTransaction as deleteCloudTransaction,
  rememberCloudAccountId,
  rememberCloudEntityId,
  resolveCloudEntityId,
  saveDocument as saveCloudDocument,
  saveFixedDeposit as saveCloudFixedDeposit,
  saveInvestmentTransaction as saveCloudInvestmentTransaction,
  saveRecurring as saveCloudRecurring,
  saveSavingsSweep as saveCloudSavingsSweep,
  saveTransaction,
} from "./cloud";

export type EngineResult = { processed: number; failed: number; offline: boolean };

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function normalizeDateColumn(value: any): string | null {
  if (!value) return null;
  const trimmed = String(value).trim();
  if (!trimmed) return null;
  if (/^\d{4}$/.test(trimmed)) return `${trimmed}-01-01`;
  if (/^\d{4}-\d{2}$/.test(trimmed)) return `${trimmed}-01`;
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString().slice(0, 10);
}

const ENTITY_DEPENDENCY_ORDER: Record<string, number> = {
  accounts: 1,
  holdings: 2,
  assets: 3,
  liabilities: 4,
  goals: 5,
  budgets: 6,
  recurring: 7,
  transactions: 8,
  investment_transactions: 9,
  fixed_deposits: 10,
  savings_sweeps: 11,
  documents: 12,
};

let processSyncMutex: Promise<EngineResult> | null = null;

export function normalizeSyncEntity(entity: string): string {
  const key = (entity || "").trim().toLowerCase();
  const aliases: Record<string, string> = {
    account: "accounts",
    accounts: "accounts",
    transaction: "transactions",
    transactions: "transactions",
    asset: "assets",
    assets: "assets",
    liability: "liabilities",
    liabilities: "liabilities",
    goal: "goals",
    goals: "goals",
    budget: "budgets",
    budgets: "budgets",
    holding: "holdings",
    holdings: "holdings",
    recurring: "recurring",
    recurring_rules: "recurring",
    investment_transaction: "investment_transactions",
    investment_transactions: "investment_transactions",
    investmenttransactions: "investment_transactions",
    fixed_deposit: "fixed_deposits",
    fixed_deposits: "fixed_deposits",
    fixeddeposits: "fixed_deposits",
    fd: "fixed_deposits",
    fds: "fixed_deposits",
    savings_sweep: "savings_sweeps",
    savings_sweeps: "savings_sweeps",
    savingssweeps: "savings_sweeps",
    document: "documents",
    documents: "documents",
  };
  return aliases[key] ?? "";
}

const tableFor = (entity: string): string | undefined =>
  ({
    accounts: "accounts",
    transactions: "transactions",
    assets: "assets",
    liabilities: "liabilities",
    goals: "goals",
    budgets: "budgets",
    holdings: "holdings",
    recurring: "recurring_rules",
    investment_transactions: "investment_transactions",
    fixed_deposits: "fixed_deposits",
    savings_sweeps: "savings_sweeps",
    documents: "documents",
  } as Record<string, string>)[normalizeSyncEntity(entity)];

const singularFor = (canonical: string): string =>
  ({
    accounts: "account",
    transactions: "transaction",
    assets: "asset",
    liabilities: "liability",
    goals: "goal",
    budgets: "budget",
    holdings: "holding",
    recurring: "recurring",
    investment_transactions: "investment_transaction",
    fixed_deposits: "fixed_deposit",
    savings_sweeps: "savings_sweep",
    documents: "document",
  } as Record<string, string>)[canonical] ?? canonical;

async function resolveOptionalCloudId(singular: string, entityId: string): Promise<string | null> {
  if (UUID_REGEX.test(entityId)) return entityId;
  try {
    return await resolveCloudEntityId(singular, entityId);
  } catch {
    return null;
  }
}

export function mapPayloadToDatabaseRow(
  entity: string,
  entityId: string,
  payload: Record<string, any>,
  userId: string,
  version: number
): Record<string, any> {
  const canonical = normalizeSyncEntity(entity);
  const nowIso = new Date().toISOString();
  const base: Record<string, any> = {
    user_id: userId,
    updated_at: nowIso,
  };
  if (Number.isSafeInteger(version) && version > 0) base.client_version = version;

  if (UUID_REGEX.test(entityId)) {
    base.id = entityId;
  }

  switch (canonical) {
    case "accounts":
      return {
        ...base,
        name: payload.name,
        institution: payload.institution ?? null,
        account_number_last4: payload.accountNumber ?? payload.account_number_last4 ?? null,
        type: payload.type ?? "bank",
        balance: Number(payload.balance ?? 0),
        currency: payload.currency ?? "INR",
        connected: Boolean(payload.connected),
        archived: Boolean(payload.archived),
        last_synced_at: payload.lastSyncedAt ?? nowIso,
      };
    case "assets":
      return {
        ...base,
        name: payload.name,
        type: payload.type ?? "other",
        purchase_value: Number(payload.purchaseValue ?? payload.purchase_value ?? 0),
        current_value: Number(payload.currentValue ?? payload.current_value ?? 0),
        purchase_date: normalizeDateColumn(payload.purchaseDate ?? payload.purchase_date),
      };
    case "liabilities":
      return {
        ...base,
        name: payload.name,
        original_amount: Number(payload.originalAmount ?? payload.original_amount ?? 0),
        outstanding_amount: Number(payload.outstandingAmount ?? payload.outstanding_amount ?? 0),
      };
    case "goals":
      return {
        ...base,
        name: payload.name,
        target: Number(payload.target ?? 0),
        current: Number(payload.current ?? 0),
        deadline: normalizeDateColumn(payload.deadline),
      };
    case "budgets": {
      const rollover = Boolean(payload.rollover);
      return {
        ...base,
        category: payload.category ?? "Other",
        monthly_limit: Number(payload.monthlyLimit ?? payload.monthly_limit ?? 0),
        rollover,
        unused_action:
          payload.unusedAction ??
          payload.unused_action ??
          (rollover ? "carry_over" : "transfer_to_savings"),
        is_deleted: false,
        deleted_at: null,
      };
    }
    case "holdings":
      return {
        ...base,
        symbol: payload.symbol,
        name: payload.name,
        asset_class: payload.assetClass ?? payload.asset_class ?? "equity",
        quantity: Number(payload.quantity ?? 0),
        average_cost: Number(payload.averageCost ?? payload.average_cost ?? 0),
        current_price: Number(payload.currentPrice ?? payload.current_price ?? 0),
        currency: payload.currency ?? "INR",
      };
    case "recurring":
      return {
        ...base,
        name: payload.name,
        account_id: payload.accountId ?? payload.account_id ?? null,
        amount: Number(payload.amount ?? 0),
        type: payload.type ?? "expense",
        category: payload.category ?? "Other",
        merchant: payload.merchant ?? null,
        frequency: payload.frequency ?? "monthly",
        next_run: payload.nextRun ?? payload.next_run ?? nowIso.slice(0, 10),
        active: payload.active !== false,
        anchor_day: payload.anchorDay ?? payload.anchor_day ?? null,
      };
    case "investment_transactions":
      return {
        ...base,
        holding_id: payload.holdingId ?? payload.holding_id ?? null,
        transaction_date: payload.date ?? payload.transaction_date ?? nowIso,
        type: payload.type ?? "buy",
        quantity: Number(payload.quantity ?? 0),
        price: Number(payload.price ?? 0),
        fees: Number(payload.fees ?? 0),
        note: payload.note ?? null,
      };
    case "fixed_deposits":
      return {
        ...base,
        bank_name: payload.bankName ?? payload.bank_name ?? "Bank",
        account_number_last4: payload.accountNumber ?? payload.account_number_last4 ?? null,
        deposit_amount: Number(payload.depositAmount ?? payload.deposit_amount ?? 0),
        interest_rate: Number(payload.interestRate ?? payload.interest_rate ?? 0),
        compounding_frequency: payload.compoundingFrequency ?? payload.compounding_frequency ?? "quarterly",
        start_date: payload.startDate ?? payload.start_date ?? nowIso.slice(0, 10),
        tenure_months: Number(payload.tenureMonths ?? payload.tenure_months ?? 12),
        maturity_date: payload.maturityDate ?? payload.maturity_date ?? nowIso.slice(0, 10),
        maturity_amount: Number(payload.maturityAmount ?? payload.maturity_amount ?? 0),
        periodic_payout_amount: payload.periodicPayoutAmount ?? payload.periodic_payout_amount ?? null,
        auto_renewal: Boolean(payload.autoRenewal ?? payload.auto_renewal),
        payout_option: payload.payoutOption ?? payload.payout_option ?? "cumulative",
        tax_saver_80c: Boolean(payload.taxSaver80C ?? payload.tax_saver_80c),
        notes: payload.notes ?? null,
      };
    case "savings_sweeps":
      return {
        ...base,
        sweep_month: payload.month ?? payload.sweep_month ?? nowIso.slice(0, 7),
        swept_at: payload.sweptAt ?? payload.swept_at ?? nowIso,
        total_swept: Number(payload.totalSwept ?? payload.total_swept ?? 0),
        breakdown: Array.isArray(payload.breakdown) ? payload.breakdown : [],
        destination_account_id: payload.destinationAccountId ?? payload.destination_account_id ?? null,
      };
    case "documents":
      return {
        ...base,
        title: payload.name ?? payload.title ?? "Document",
        file_name: payload.fileName ?? payload.file_name ?? payload.name ?? null,
        category: payload.category ?? "General",
        mime_type: payload.mimeType ?? payload.mime_type ?? null,
        storage_path: payload.fileUri ?? payload.uri ?? payload.storage_path ?? null,
        file_size: payload.size ?? payload.file_size ?? null,
        amount: payload.amount ?? null,
        document_date: normalizeDateColumn(payload.documentDate ?? payload.document_date),
        notes: payload.notes ?? null,
      };
    default:
      return { ...base, ...payload };
  }
}

async function softDeleteEntityByCanonical(canonical: string, entityId: string): Promise<void> {
  switch (canonical) {
    case "accounts":
      await deleteCloudAccount(entityId);
      return;
    case "assets":
      await deleteCloudAsset(entityId);
      return;
    case "liabilities":
      await deleteCloudLiability(entityId);
      return;
    case "goals":
      await deleteCloudGoal(entityId);
      return;
    case "budgets":
      await deleteCloudBudget(entityId);
      return;
    case "holdings":
      await deleteCloudHolding(entityId);
      return;
    case "recurring":
      await deleteCloudRecurring(entityId);
      return;
    default:
      return;
  }
}

async function processSyncQueueInternal(): Promise<EngineResult> {
  if (!supabase) return { processed: 0, failed: 0, offline: true };
  try {
    const NetInfoMod = require("@react-native-community/netinfo");
    const netFn = NetInfoMod?.default?.fetch || NetInfoMod?.fetch;
    if (typeof netFn === "function") {
      const net = await netFn();
      if (net && net.isConnected === false) {
        return { processed: 0, failed: 0, offline: true };
      }
    }
  } catch {
    // Allow sync attempt if NetInfo check is unavailable
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    const q = await loadSyncQueue().catch(() => []);
    return { processed: 0, failed: q.length, offline: false };
  }

  const activeUid = getPrivateStorageUserId();
  if (activeUid && activeUid !== user.id) {
    return { processed: 0, failed: 0, offline: false };
  }

  const rawQueue = await loadSyncQueue();
  const orderedQueue = [...rawQueue].sort((a: SyncOperation, b: SyncOperation) => {
    const orderA = ENTITY_DEPENDENCY_ORDER[normalizeSyncEntity(a.entity)] ?? 99;
    const orderB = ENTITY_DEPENDENCY_ORDER[normalizeSyncEntity(b.entity)] ?? 99;
    if (orderA !== orderB) return orderA - orderB;
    return a.version - b.version;
  });

  let processed = 0;
  let failed = 0;
  let completed: string[] = [];
  const markCompleted = async (id: string) => {
    completed.push(id);
    if (completed.length >= 50) {
      await removeSyncOperations(completed);
      completed = [];
    }
  };

  for (const op of orderedQueue) {
    if (getPrivateStorageUserId() && getPrivateStorageUserId() !== user.id) {
      break;
    }

    try {
      const canonical = normalizeSyncEntity(op.entity);
      const table = tableFor(op.entity);
      if (!table || !canonical) {
        logger.warn(`Quarantining unsupported sync queue entity: ${op.entity}`);
        await enqueueDeadLetterSync(op, `Unsupported sync entity: ${op.entity}`);
        await markCompleted(op.id);
        failed++;
        continue;
      }

      if (canonical === "transactions") {
        if (op.action === "delete") {
          if (await resolveOptionalCloudId("transaction", op.entityId)) {
            await deleteCloudTransaction(op.entityId);
          }
          await markCompleted(op.id);
          processed++;
          continue;
        }
        await saveTransaction(op.payload);
        if (op.payload?.externalId) await rememberExternalId(op.payload.externalId);
        await markCompleted(op.id);
        processed++;
        continue;
      }

      if (canonical === "investment_transactions") {
        if (op.action === "delete") {
          if (await resolveOptionalCloudId("investment_transaction", op.entityId)) {
            await deleteCloudInvestmentTransaction(op.entityId);
          }
        } else {
          await saveCloudInvestmentTransaction(op.payload);
        }
        await markCompleted(op.id);
        processed++;
        continue;
      }

      if (canonical === "fixed_deposits") {
        if (op.action === "delete") {
          if (await resolveOptionalCloudId("fixed_deposit", op.entityId)) {
            await deleteCloudFixedDeposit(op.entityId);
          }
        } else {
          await saveCloudFixedDeposit(op.payload);
        }
        await markCompleted(op.id);
        processed++;
        continue;
      }

      if (canonical === "savings_sweeps") {
        if (op.action === "delete") {
          await deleteCloudSavingsSweep(op.entityId, op.payload?.month);
        } else {
          await saveCloudSavingsSweep(op.payload);
        }
        await markCompleted(op.id);
        processed++;
        continue;
      }

      if (canonical === "documents") {
        if (op.action === "delete") {
          if (await resolveOptionalCloudId("document", op.entityId)) {
            await deleteCloudDocument(op.entityId);
          }
        } else {
          await saveCloudDocument(op.payload);
        }
        await markCompleted(op.id);
        processed++;
        continue;
      }

      if (canonical === "recurring" && op.action !== "delete") {
        await saveCloudRecurring(op.payload);
        await markCompleted(op.id);
        processed++;
        continue;
      }

      const singular = singularFor(canonical);
      if (op.action === "delete") {
        if (canonical === "accounts") {
          await deleteCloudAccount(op.entityId, op.payload);
        } else {
          const mappedId = await resolveOptionalCloudId(singular, op.entityId);
          if (mappedId && UUID_REGEX.test(mappedId)) {
            await softDeleteEntityByCanonical(canonical, mappedId);
          }
        }
        await markCompleted(op.id);
        processed++;
        continue;
      }

      const resolvedId = (await resolveOptionalCloudId(singular, op.entityId)) ?? op.entityId;
        // Queue versions are timestamps used for ordering, not database row revisions.
        const revision = Number(op.payload?.clientVersion ?? op.payload?.client_version ?? 0);
        const row = mapPayloadToDatabaseRow(canonical, resolvedId, op.payload || {}, user.id, revision);

      const query = row.id
        ? supabase.from(table).upsert(row).select("id").single()
        : supabase.from(table).insert(row).select("id").single();
      const { data, error } = await query;
      if (error) throw error;

      if (data?.id) {
        if (canonical === "accounts") {
          rememberCloudAccountId(op.entityId, String(data.id));
        } else {
          rememberCloudEntityId(singular, op.entityId, String(data.id));
        }
      }

      await markCompleted(op.id);
      processed++;
    } catch (e: any) {
      failed++;
      await updateSyncOperation(op.id, {
        attempts: op.attempts + 1,
        lastError: e?.message || "Sync failed",
      });
    }
  }

  if (completed.length) await removeSyncOperations(completed);
  return { processed, failed, offline: false };
}

export async function processSyncQueue(): Promise<EngineResult> {
  if (processSyncMutex) return processSyncMutex;
  processSyncMutex = processSyncQueueInternal().finally(() => {
    processSyncMutex = null;
  });
  return processSyncMutex;
}
