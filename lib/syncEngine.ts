import NetInfo from "@react-native-community/netinfo";
import { loadSyncQueue, removeSyncOperation, updateSyncOperation } from "./syncQueue";
import { supabase } from "./supabase";
import { rememberExternalId } from "./idempotency";
import {
  deleteDocument as deleteCloudDocument,
  deleteFixedDeposit as deleteCloudFixedDeposit,
  deleteInvestmentTransaction as deleteCloudInvestmentTransaction,
  deleteTransaction as deleteCloudTransaction,
  rememberCloudAccountId,
  rememberCloudEntityId,
  resolveCloudEntityId,
  saveDocument as saveCloudDocument,
  saveFixedDeposit as saveCloudFixedDeposit,
  saveInvestmentTransaction as saveCloudInvestmentTransaction,
  saveSavingsSweep as saveCloudSavingsSweep,
  saveTransaction,
} from "./cloud";

export type EngineResult = { processed: number; failed: number; offline: boolean };

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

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
    fixed_deposit: "fixed_deposits",
    fixed_deposits: "fixed_deposits",
    fd: "fixed_deposits",
    fds: "fixed_deposits",
    savings_sweep: "savings_sweeps",
    savings_sweeps: "savings_sweeps",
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
    client_version: version,
    updated_at: nowIso,
  };

  if (UUID_REGEX.test(entityId)) {
    base.id = entityId;
  }

  switch (canonical) {
    case "accounts":
      return {
        ...base,
        name: payload.name,
        institution: payload.institution ?? null,
        type: payload.type ?? "bank",
        balance: Number(payload.balance ?? 0),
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
        purchase_date: payload.purchaseDate ?? payload.purchase_date ?? null,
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
        deadline: payload.deadline ?? null,
      };
    case "budgets":
      return {
        ...base,
        category: payload.category ?? "Other",
        monthly_limit: Number(payload.monthlyLimit ?? payload.monthly_limit ?? 0),
        rollover: Boolean(payload.rollover),
        unused_action: payload.unusedAction ?? payload.unused_action ?? "carry_over",
      };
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
        amount: Number(payload.amount ?? 0),
        type: payload.type ?? "expense",
        category: payload.category ?? "Other",
        merchant: payload.merchant ?? null,
        frequency: payload.frequency ?? "monthly",
        next_run: payload.nextRun ?? payload.next_run ?? nowIso.slice(0, 10),
        active: payload.active !== false,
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
        category: payload.category ?? "General",
        mime_type: payload.mimeType ?? payload.mime_type ?? null,
        storage_path: payload.uri ?? payload.storage_path ?? null,
        file_size: payload.size ?? payload.file_size ?? null,
      };
    default:
      return { ...base, ...payload };
  }
}

export async function processSyncQueue(): Promise<EngineResult> {
  const net = await NetInfo.fetch();
  if (!net.isConnected) return { processed: 0, failed: 0, offline: true };
  if (!supabase) return { processed: 0, failed: 0, offline: true };

  const q = await loadSyncQueue();
  let processed = 0;
  let failed = 0;

  for (const op of q.slice(0, 50)) {
    try {
      const canonical = normalizeSyncEntity(op.entity);
      const table = tableFor(op.entity);
      if (!table || !canonical) {
        await removeSyncOperation(op.id);
        continue;
      }

      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        failed++;
        continue;
      }

      if (canonical === "transactions") {
        if (op.action === "delete") {
          if (await resolveOptionalCloudId("transaction", op.entityId)) {
            await deleteCloudTransaction(op.entityId);
          }
          await removeSyncOperation(op.id);
          processed++;
          continue;
        }
        await saveTransaction(op.payload);
        if (op.payload?.externalId) await rememberExternalId(op.payload.externalId);
        await removeSyncOperation(op.id);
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
        await removeSyncOperation(op.id);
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
        await removeSyncOperation(op.id);
        processed++;
        continue;
      }

      if (canonical === "savings_sweeps") {
        if (op.action !== "delete") {
          await saveCloudSavingsSweep(op.payload);
        }
        await removeSyncOperation(op.id);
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
        await removeSyncOperation(op.id);
        processed++;
        continue;
      }

      const singular = singularFor(canonical);
      if (op.action === "delete") {
        const mappedId = await resolveOptionalCloudId(singular, op.entityId);
        if (mappedId && UUID_REGEX.test(mappedId)) {
          const { error } = await supabase.from(table).delete().eq("id", mappedId).eq("user_id", user.id);
          if (error) throw error;
        }
        await removeSyncOperation(op.id);
        processed++;
        continue;
      }

      const resolvedId = (await resolveOptionalCloudId(singular, op.entityId)) ?? op.entityId;
      const row = mapPayloadToDatabaseRow(canonical, resolvedId, op.payload || {}, user.id, op.version);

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

      await removeSyncOperation(op.id);
      processed++;
    } catch (e: any) {
      failed++;
      await updateSyncOperation(op.id, {
        attempts: op.attempts + 1,
        lastError: e?.message || "Sync failed",
      });
    }
  }

  return { processed, failed, offline: false };
}
