import { getPrivateStorageKey, getPrivateStorageUserId } from "./privateStorage";
import { readSecureLedger, writeSecureLedger } from "./secureLedgerStorage";
import { ParsedSMSAlert } from "./smsTracker";
import { useFinanceStore } from "./store";
import { Transaction } from "./types";

const RECON_LOG_KEY = "financeos_voice_sms_reconcile_v1";
const RECON_PREFS_KEY = "financeos_voice_sms_reconcile_prefs_v1";
const MAX_AUDIT_ENTRIES = 120;

export type ReconciliationStatus =
  | "matched"
  | "potential_duplicate"
  | "unmatched_sms"
  | "resolved_merged"
  | "resolved_kept_both"
  | "dismissed";

export interface ReconciliationPreferences {
  windowMinutes: number; // default 180 min (3 hours)
  autoMergeHighConfidence: boolean;
}

export interface VoiceSmsCandidatePair {
  id: string;
  voiceTx: Transaction;
  smsTx?: Transaction;
  smsAlert?: ParsedSMSAlert;
  status: "matched" | "potential_duplicate";
  score: number; // 0..1
  reasons: string[];
  minutesApart: number;
}

export interface ReconciliationAuditEntry {
  id: string;
  timestamp: string;
  action: "merged_existing" | "merged_incoming_sms" | "kept_both" | "dismissed";
  voiceTransactionId: string;
  smsTransactionId?: string;
  smsReference?: string;
  amount: number;
  note: string;
}

const DEFAULT_PREFS: ReconciliationPreferences = {
  windowMinutes: 180,
  autoMergeHighConfidence: true,
};

export async function getReconciliationPreferences(): Promise<ReconciliationPreferences> {
  try {
    let { data } = await readSecureLedger<Partial<ReconciliationPreferences>>(
      getPrivateStorageKey(RECON_PREFS_KEY)
    );
    if (!data && getPrivateStorageUserId() === null) {
      data = (await readSecureLedger<Partial<ReconciliationPreferences>>(RECON_PREFS_KEY)).data;
    }
    return {
      windowMinutes: Number.isFinite(data?.windowMinutes)
        ? Math.max(15, Math.min(1440, Number(data!.windowMinutes)))
        : DEFAULT_PREFS.windowMinutes,
      autoMergeHighConfidence: data?.autoMergeHighConfidence !== false,
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export async function saveReconciliationPreferences(
  updates: Partial<ReconciliationPreferences>
): Promise<ReconciliationPreferences> {
  const current = await getReconciliationPreferences();
  const next: ReconciliationPreferences = {
    windowMinutes: updates.windowMinutes !== undefined
      ? Math.max(15, Math.min(1440, updates.windowMinutes))
      : current.windowMinutes,
    autoMergeHighConfidence: updates.autoMergeHighConfidence ?? current.autoMergeHighConfidence,
  };
  await writeSecureLedger(getPrivateStorageKey(RECON_PREFS_KEY), next);
  return next;
}

export async function getReconciliationAuditLog(): Promise<ReconciliationAuditEntry[]> {
  try {
    let { data } = await readSecureLedger<ReconciliationAuditEntry[]>(
      getPrivateStorageKey(RECON_LOG_KEY)
    );
    if (!Array.isArray(data) && getPrivateStorageUserId() === null) {
      data = (await readSecureLedger<ReconciliationAuditEntry[]>(RECON_LOG_KEY)).data;
    }
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

async function appendReconciliationAudit(
  entry: Omit<ReconciliationAuditEntry, "id" | "timestamp">
): Promise<void> {
  const key = getPrivateStorageKey(RECON_LOG_KEY);
  try {
    let existing: ReconciliationAuditEntry[] = [];
    try {
      const { data } = await readSecureLedger<ReconciliationAuditEntry[]>(key);
      if (Array.isArray(data)) existing = data;
    } catch {
      existing = [];
    }
    const item: ReconciliationAuditEntry = {
      ...entry,
      id: `recon-log-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp: new Date().toISOString(),
    };
    await writeSecureLedger(key, [item, ...existing].slice(0, MAX_AUDIT_ENTRIES));
  } catch {
    // Audit failure must never corrupt ledger state.
  }
}

function normalizeTokens(value: string | undefined): string[] {
  return (value || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((tok) => tok.length >= 3);
}

function tokenOverlapScore(a: string | undefined, b: string | undefined): number {
  const ta = normalizeTokens(a);
  const tb = normalizeTokens(b);
  if (!ta.length || !tb.length) return 0;
  let hits = 0;
  for (const word of ta) {
    if (tb.some((other) => other === word || other.includes(word) || word.includes(other))) {
      hits += 1;
    }
  }
  return hits / Math.max(ta.length, tb.length);
}

function sameTransactionDirection(aType: string, bType: string): boolean {
  const debitGroup = new Set(["expense", "fee", "liability_payment"]);
  const creditGroup = new Set(["income", "refund"]);
  if (aType === bType) return true;
  if (debitGroup.has(aType) && debitGroup.has(bType)) return true;
  if (creditGroup.has(aType) && creditGroup.has(bType)) return true;
  return false;
}

export function scoreVoiceVsSmsMatch(
  voiceTx: Transaction,
  smsLike: {
    amount: number;
    type: string;
    accountId?: string;
    date: string;
    merchant?: string;
    note?: string;
    paymentMethod?: string;
  },
  windowMinutes = DEFAULT_PREFS.windowMinutes
): { score: number; reasons: string[]; minutesApart: number; status: "matched" | "potential_duplicate" | null } {
  if (voiceTx.source !== "voice") {
    return { score: 0, reasons: [], minutesApart: Number.POSITIVE_INFINITY, status: null };
  }
  if (voiceTx.accountId && smsLike.accountId && voiceTx.accountId !== smsLike.accountId) {
    return { score: 0, reasons: ["Different accounts"], minutesApart: Number.POSITIVE_INFINITY, status: null };
  }
  if (!sameTransactionDirection(voiceTx.type, smsLike.type)) {
    return { score: 0, reasons: [], minutesApart: Number.POSITIVE_INFINITY, status: null };
  }
  if (Math.abs(voiceTx.amount - smsLike.amount) > 0.01) {
    return { score: 0, reasons: [], minutesApart: Number.POSITIVE_INFINITY, status: null };
  }

  const minutesApart = Math.round(
    Math.abs(new Date(voiceTx.date).getTime() - new Date(smsLike.date).getTime()) / 60_000
  );
  if (!Number.isFinite(minutesApart) || minutesApart > windowMinutes) {
    return { score: 0, reasons: [], minutesApart, status: null };
  }

  let score = 0.45; // exact amount + compatible type + within time window
  const reasons: string[] = [
    `Same amount (₹${voiceTx.amount}) within ${minutesApart} min`,
  ];

  if (smsLike.accountId && voiceTx.accountId === smsLike.accountId) {
    score += 0.18;
    reasons.push("Same account");
  }

  const merchantSim = Math.max(
    tokenOverlapScore(voiceTx.merchant, smsLike.merchant),
    tokenOverlapScore(voiceTx.note, smsLike.merchant),
    tokenOverlapScore(voiceTx.category, smsLike.merchant)
  );
  if (merchantSim >= 0.4) {
    score += 0.27;
    reasons.push("Merchant/narration match");
  } else if (merchantSim > 0) {
    score += 0.12;
    reasons.push("Partial merchant similarity");
  }

  if (
    voiceTx.paymentMethod &&
    smsLike.paymentMethod &&
    voiceTx.paymentMethod.toLowerCase() === smsLike.paymentMethod.toLowerCase()
  ) {
    score += 0.1;
    reasons.push(`Same payment method (${smsLike.paymentMethod})`);
  }

  const clamped = Number(Math.min(0.99, score).toFixed(2));
  const status: "matched" | "potential_duplicate" = clamped >= 0.78 ? "matched" : "potential_duplicate";
  return { score: clamped, reasons, minutesApart, status };
}

/**
 * Finds all matching or potential duplicate pairs between Voice-logged ledger rows
 * and SMS-synced ledger rows that were previously saved independently.
 */
export function detectVoiceSmsPairsInLedger(
  transactions: Transaction[],
  windowMinutes = DEFAULT_PREFS.windowMinutes
): VoiceSmsCandidatePair[] {
  const voiceRows = transactions.filter(
    (t) => t.source === "voice" && !t.tags?.includes("reconciled_dismissed")
  );
  const smsRows = transactions.filter(
    (t) => t.source === "sync" && !t.tags?.includes("reconciled_dismissed")
  );

  const pairs: VoiceSmsCandidatePair[] = [];
  const pairedSmsIds = new Set<string>();

  for (const voiceTx of voiceRows) {
    // Skip if already reconciled cleanly onto this row
    if (voiceTx.tags?.includes("reconciled_voice_sms") && voiceTx.externalId) continue;

    let best: VoiceSmsCandidatePair | null = null;
    for (const smsTx of smsRows) {
      if (pairedSmsIds.has(smsTx.id)) continue;
      const evalRes = scoreVoiceVsSmsMatch(voiceTx, smsTx, windowMinutes);
      if (!evalRes.status) continue;
      if (!best || evalRes.score > best.score) {
        best = {
          id: `${voiceTx.id}::${smsTx.id}`,
          voiceTx,
          smsTx,
          status: evalRes.status,
          score: evalRes.score,
          reasons: evalRes.reasons,
          minutesApart: evalRes.minutesApart,
        };
      }
    }
    if (best && best.smsTx) {
      pairedSmsIds.add(best.smsTx.id);
      pairs.push(best);
    }
  }

  return pairs.sort((a, b) => b.score - a.score);
}

/**
 * Evaluates a live incoming SMS alert against existing Voice entries before creating
 * a second ledger row.
 */
export function matchIncomingSmsWithVoiceEntry(
  alert: ParsedSMSAlert,
  accountId: string,
  transactions: Transaction[],
  windowMinutes = DEFAULT_PREFS.windowMinutes
): VoiceSmsCandidatePair | null {
  let best: VoiceSmsCandidatePair | null = null;
  const resolvedType = alert.isReversal ? "refund" : alert.transactionType || alert.type;

  for (const voiceTx of transactions) {
    if (voiceTx.source !== "voice") continue;
    const evalRes = scoreVoiceVsSmsMatch(
      voiceTx,
      {
        amount: alert.amount,
        type: resolvedType,
        accountId,
        date: alert.date,
        merchant: alert.merchant,
        paymentMethod: alert.paymentMethod,
      },
      windowMinutes
    );
    if (!evalRes.status) continue;
    if (!best || evalRes.score > best.score) {
      best = {
        id: `${voiceTx.id}::${alert.id}`,
        voiceTx,
        smsAlert: alert,
        status: evalRes.status,
        score: evalRes.score,
        reasons: evalRes.reasons,
        minutesApart: evalRes.minutesApart,
      };
    }
  }

  return best;
}

/**
 * Merges a live SMS alert confirmation onto an existing Voice transaction without double-deducting.
 */
export async function mergeIncomingSmsIntoVoiceTransaction(
  voiceTxId: string,
  alert: ParsedSMSAlert
): Promise<boolean> {
  const store = useFinanceStore.getState();
  const voiceTx = store.transactions.find((t) => t.id === voiceTxId);
  if (!voiceTx) return false;

  const mergedTags = Array.from(
    new Set([
      ...(voiceTx.tags ?? []),
      "voice",
      "sms_verified",
      "reconciled_voice_sms",
      ...(alert.referenceNo ? [`ref:${alert.referenceNo.toLowerCase()}`] : []),
      ...(alert.fingerprint ? [`fp:${alert.fingerprint}`] : []),
    ])
  );

  const noteParts = [
    voiceTx.note,
    `SMS Verified (${alert.bankName || "Bank"})${alert.referenceNo ? ` Ref ${alert.referenceNo}` : ""}`,
  ].filter(Boolean);

  store.updateTransaction(voiceTx.id, {
    externalId: voiceTx.externalId || alert.externalId || alert.referenceNo,
    paymentMethod: alert.paymentMethod || voiceTx.paymentMethod,
    merchant: voiceTx.merchant || alert.merchant,
    tags: mergedTags,
    note: noteParts.join(" · "),
  });

  await appendReconciliationAudit({
    action: "merged_incoming_sms",
    voiceTransactionId: voiceTx.id,
    smsReference: alert.referenceNo,
    amount: voiceTx.amount,
    note: `Reconciled live SMS (${alert.merchant}) onto Voice entry "${voiceTx.merchant || voiceTx.category}".`,
  });

  return true;
}

/**
 * Merges an already-saved SMS transaction and Voice transaction into one clean ledger record,
 * automatically reversing the redundant SMS balance deduction via store.deleteTransaction().
 */
export async function mergeExistingVoiceAndSmsPair(
  voiceTxId: string,
  smsTxId: string
): Promise<boolean> {
  const store = useFinanceStore.getState();
  const voiceTx = store.transactions.find((t) => t.id === voiceTxId);
  const smsTx = store.transactions.find((t) => t.id === smsTxId);
  if (!voiceTx || !smsTx) return false;

  const mergedTags = Array.from(
    new Set([
      ...(voiceTx.tags ?? []),
      ...(smsTx.tags ?? []),
      "voice",
      "sms_verified",
      "reconciled_voice_sms",
    ])
  );

  const mergedNote = [voiceTx.note, smsTx.note].filter(Boolean).join(" · ") || undefined;

  store.updateTransaction(voiceTx.id, {
    externalId: smsTx.externalId || voiceTx.externalId,
    paymentMethod: smsTx.paymentMethod || voiceTx.paymentMethod,
    tags: mergedTags,
    note: mergedNote,
  });

  // Delete redundant duplicate SMS transaction so balance is restored cleanly.
  store.deleteTransaction(smsTx.id);

  await appendReconciliationAudit({
    action: "merged_existing",
    voiceTransactionId: voiceTx.id,
    smsTransactionId: smsTx.id,
    smsReference: smsTx.externalId,
    amount: voiceTx.amount,
    note: `Merged Voice ("${voiceTx.merchant || voiceTx.category}") + SMS ("${smsTx.merchant || smsTx.category}") without double-counting.`,
  });

  return true;
}

export async function keepBothReconciliationPair(pair: VoiceSmsCandidatePair): Promise<void> {
  const store = useFinanceStore.getState();
  if (pair.smsTx) {
    store.updateTransaction(pair.voiceTx.id, {
      tags: Array.from(new Set([...(pair.voiceTx.tags ?? []), "reconciled_dismissed"])),
    });
    store.updateTransaction(pair.smsTx.id, {
      tags: Array.from(new Set([...(pair.smsTx.tags ?? []), "reconciled_dismissed"])),
    });
  }
  await appendReconciliationAudit({
    action: "kept_both",
    voiceTransactionId: pair.voiceTx.id,
    smsTransactionId: pair.smsTx?.id,
    amount: pair.voiceTx.amount,
    note: `Kept both Voice and SMS transactions as distinct purchases.`,
  });
}

export async function dismissReconciliationPair(pair: VoiceSmsCandidatePair): Promise<void> {
  const store = useFinanceStore.getState();
  store.updateTransaction(pair.voiceTx.id, {
    tags: Array.from(new Set([...(pair.voiceTx.tags ?? []), "reconciled_dismissed"])),
  });
  await appendReconciliationAudit({
    action: "dismissed",
    voiceTransactionId: pair.voiceTx.id,
    smsTransactionId: pair.smsTx?.id,
    amount: pair.voiceTx.amount,
    note: `Dismissed reconciliation suggestion for ₹${pair.voiceTx.amount}.`,
  });
}
