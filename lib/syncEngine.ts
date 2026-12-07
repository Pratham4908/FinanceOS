import { logger } from "./logger";
import NetInfo from "@react-native-community/netinfo";
import { loadSyncQueue, removeSyncOperation, updateSyncOperation } from "./syncQueue";
import { supabase } from "./supabase";
import { hasSeenExternalId, rememberExternalId } from "./idempotency";
import { deleteTransaction as deleteCloudTransaction, saveTransaction } from "./cloud";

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
  } as Record<string, string>)[normalizeSyncEntity(entity)];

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
          await deleteCloudTransaction(op.entityId);
          await removeSyncOperation(op.id);
          processed++;
          continue;
        }
        if (op.payload?.externalId && (await hasSeenExternalId(op.payload.externalId))) {
          await removeSyncOperation(op.id);
          continue;
        }
        await saveTransaction(op.payload);
        if (op.payload?.externalId) await rememberExternalId(op.payload.externalId);
        await removeSyncOperation(op.id);
        processed++;
        continue;
      }

      if (op.action === "delete") {
        if (UUID_REGEX.test(op.entityId)) {
          const { error } = await supabase.from(table).delete().eq("id", op.entityId).eq("user_id", user.id);
          if (error) throw error;
        }
        await removeSyncOperation(op.id);
        processed++;
        continue;
      }

      const row = mapPayloadToDatabaseRow(canonical, op.entityId, op.payload || {}, user.id, op.version);
      if (canonical === "budgets" && !UUID_REGEX.test(op.entityId)) {
        logger.info("SYNC SKIP LEGACY BUDGET ID");
      }

      const { error } = await supabase.from(table).upsert(row);
      if (error) throw error;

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
