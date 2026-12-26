import { Transaction } from "./types";

export type SplitMode = "equal" | "exact" | "percent";

export interface BillParticipant {
  id: string;
  name: string;
  phone?: string;
  amount: number;
  percentage?: number;
  isPaid: boolean;
}

export interface BillSplitSummary {
  title: string;
  totalAmount: number;
  mode: SplitMode;
  participants: BillParticipant[];
  settledAmount: number;
  remainingAmount: number;
  assignedTotal: number;
  unallocatedAmount: number;
  isBalanced: boolean;
  isFullySettled: boolean;
}

export interface CategorySplitItem {
  id: string;
  category: string;
  amount: number;
  note?: string;
}

export interface CategorySplitValidation {
  valid: boolean;
  assignedTotal: number;
  remaining: number;
  error?: string;
}

export interface CategorySplitPlan {
  updatedParentPatch: Partial<Transaction>;
  childTransactions: Transaction[];
}

const round2 = (value: number): number => Math.round((value + Math.sign(value) * Number.EPSILON) * 100) / 100;

export function splitBillEqually(
  title: string,
  totalAmount: number,
  participants: Array<Omit<BillParticipant, "amount">>
): BillSplitSummary {
  const safeTotal =
    Number.isFinite(totalAmount) && totalAmount > 0 ? round2(totalAmount) : 0;

  if (participants.length === 0) {
    return {
      title,
      totalAmount: safeTotal,
      mode: "equal",
      participants: [],
      settledAmount: 0,
      remainingAmount: safeTotal,
      assignedTotal: 0,
      unallocatedAmount: safeTotal,
      isBalanced: false,
      isFullySettled: false,
    };
  }

  const totalPaise = Math.round(safeTotal * 100);
  const count = participants.length;
  const basePaise = Math.floor(totalPaise / count);
  const remainderPaise = totalPaise % count;

  const calculated: BillParticipant[] = participants.map((p, idx) => {
    const sharePaise = basePaise + (idx < remainderPaise ? 1 : 0);
    const amount = round2(sharePaise / 100);

    return {
      ...p,
      amount,
      percentage: safeTotal > 0 ? Math.round((amount / safeTotal) * 100) : 0,
    };
  });

  const assignedTotal = round2(calculated.reduce((sum, p) => sum + p.amount, 0));
  const settledAmount = round2(
    calculated.filter((p) => p.isPaid).reduce((sum, p) => sum + p.amount, 0)
  );
  const remainingAmount = round2(Math.max(0, safeTotal - settledAmount));

  return {
    title,
    totalAmount: safeTotal,
    mode: "equal",
    participants: calculated,
    settledAmount,
    remainingAmount,
    assignedTotal,
    unallocatedAmount: round2(safeTotal - assignedTotal),
    isBalanced: safeTotal > 0 && Math.abs(safeTotal - assignedTotal) <= 0.001,
    isFullySettled: remainingAmount <= 0.001 && participants.length > 0 && safeTotal > 0,
  };
}

export function calculateBillSplit(
  title: string,
  totalAmount: number,
  mode: SplitMode,
  participants: Array<Omit<BillParticipant, "amount"> & { amount?: number }>
): BillSplitSummary {
  if (mode === "equal") {
    return splitBillEqually(title, totalAmount, participants);
  }

  const safeTotal =
    Number.isFinite(totalAmount) && totalAmount > 0 ? round2(totalAmount) : 0;

  let calculated: BillParticipant[] = participants.map((p) => {
    if (mode === "percent") {
      const pct = Number.isFinite(p.percentage) && (p.percentage || 0) > 0 ? Number(p.percentage) : 0;
      const amt = round2((safeTotal * pct) / 100);
      return {
        ...p,
        amount: amt,
        percentage: round2(pct),
      };
    }

    const amt = Number.isFinite(p.amount) && (p.amount || 0) > 0 ? round2(Number(p.amount)) : 0;
    return {
      ...p,
      amount: amt,
      percentage: safeTotal > 0 ? Math.round((amt / safeTotal) * 100) : 0,
    };
  });

  // In percent mode, when percentages sum cleanly to 100%, assign any sub-paise rounding residual to the last non-zero participant
  if (mode === "percent" && calculated.length > 0 && safeTotal > 0) {
    const pctSum = round2(calculated.reduce((sum, p) => sum + (p.percentage || 0), 0));
    if (Math.abs(pctSum - 100) <= 0.01) {
      const rawTotal = round2(calculated.reduce((sum, p) => sum + p.amount, 0));
      const diff = round2(safeTotal - rawTotal);
      if (diff !== 0) {
        const lastIdx = calculated.map((p) => p.amount > 0).lastIndexOf(true);
        const targetIdx = lastIdx >= 0 ? lastIdx : calculated.length - 1;
        calculated = calculated.map((p, idx) =>
          idx === targetIdx ? { ...p, amount: round2(Math.max(0, p.amount + diff)) } : p
        );
      }
    }
  }

  const assignedTotal = round2(
    calculated.reduce((sum, p) => sum + p.amount, 0)
  );
  const unallocatedAmount = round2(safeTotal - assignedTotal);
  const settledAmount = round2(
    calculated.filter((p) => p.isPaid).reduce((sum, p) => sum + p.amount, 0)
  );
  const remainingAmount = round2(Math.max(0, assignedTotal - settledAmount));

  return {
    title,
    totalAmount: safeTotal,
    mode,
    participants: calculated,
    settledAmount,
    remainingAmount,
    assignedTotal,
    unallocatedAmount,
    isBalanced: participants.length > 0 && safeTotal > 0 && Math.abs(unallocatedAmount) <= 0.001,
    isFullySettled: remainingAmount <= 0.001 && Math.abs(unallocatedAmount) <= 0.001 && participants.length > 0 && safeTotal > 0,
  };
}

export function validateCategorySplits(
  totalAmount: number,
  items: CategorySplitItem[]
): CategorySplitValidation {
  const safeTotal = round2(Number(totalAmount) || 0);
  if (safeTotal <= 0) {
    return { valid: false, assignedTotal: 0, remaining: 0, error: "Transaction amount must be positive." };
  }
  if (!Array.isArray(items) || items.length < 2) {
    const assigned = round2((items || []).reduce((sum, it) => sum + (Number(it.amount) || 0), 0));
    return {
      valid: false,
      assignedTotal: assigned,
      remaining: round2(safeTotal - assigned),
      error: "Add at least 2 category lines to split this transaction.",
    };
  }

  let assigned = 0;
  for (let i = 0; i < items.length; i += 1) {
    const item = items[i];
    if (!item.category || !item.category.trim()) {
      return {
        valid: false,
        assignedTotal: round2(assigned),
        remaining: round2(safeTotal - assigned),
        error: `Select a category for split line ${i + 1}.`,
      };
    }
    if (!Number.isFinite(item.amount) || item.amount <= 0) {
      return {
        valid: false,
        assignedTotal: round2(assigned),
        remaining: round2(safeTotal - assigned),
        error: `Amount for ${item.category} must be greater than zero.`,
      };
    }
    assigned += round2(item.amount);
  }

  assigned = round2(assigned);
  const remaining = round2(safeTotal - assigned);
  if (remaining !== 0) {
    return {
      valid: false,
      assignedTotal: assigned,
      remaining,
      error:
        remaining > 0
          ? `Allocate the remaining ₹${remaining.toLocaleString("en-IN")} across your split lines.`
          : `Split total exceeds transaction amount by ₹${Math.abs(remaining).toLocaleString("en-IN")}.`,
    };
  }

  return { valid: true, assignedTotal: assigned, remaining: 0 };
}

export function buildCategorySplitTransactions(
  parentTx: Transaction,
  items: CategorySplitItem[],
  createId: () => string
): CategorySplitPlan {
  const check = validateCategorySplits(parentTx.amount, items);
  if (!check.valid) {
    throw new Error(check.error || "Invalid split configuration.");
  }

  const totalCount = items.length;
  const normalizedTags = Array.from(
    new Set([...(parentTx.tags || []), "#split"])
  );
  const baseMerchant = (parentTx.merchant || parentTx.category || "Expense").trim();
  const timestamp = Date.now();
  const primary = items[0];

  const primaryNote = [
    parentTx.note?.trim(),
    primary.note?.trim(),
    `Split 1/${totalCount} (Orig: ₹${parentTx.amount})`,
  ]
    .filter(Boolean)
    .join(" • ");

  const updatedParentPatch: Partial<Transaction> = {
    amount: round2(primary.amount),
    category: primary.category.trim(),
    merchant: primary.note?.trim() || baseMerchant,
    note: primaryNote,
    tags: normalizedTags,
  };

  const childTransactions: Transaction[] = items.slice(1).map((item, idx) => {
    const legIndex = idx + 2;
    const itemMerchant = item.note?.trim() || `${baseMerchant} (${item.category.trim()})`;
    return {
      id: createId(),
      accountId: parentTx.accountId,
      destinationAccountId: parentTx.destinationAccountId,
      amount: round2(item.amount),
      type: parentTx.type,
      category: item.category.trim(),
      merchant: itemMerchant,
      note: `Split ${legIndex}/${totalCount} from ${baseMerchant} (Orig: ₹${parentTx.amount})`,
      paymentMethod: parentTx.paymentMethod,
      date: parentTx.date,
      source: "manual",
      externalId: `split:${parentTx.id}:${legIndex}:${timestamp}`,
      tags: normalizedTags,
    };
  });

  return { updatedParentPatch, childTransactions };
}

export function generateShareableSettlementText(
  billTitle: string,
  totalAmount: number,
  participants: BillParticipant[]
): string {
  const lines = participants.map(
    (p) => `- ${p.name}: ₹${p.amount.toLocaleString("en-IN")} ${p.isPaid ? "(Paid)" : "(Pending)"}`
  );
  return [
    `Bill Split: ${billTitle || "Shared Expense"}`,
    `Total Amount: ₹${totalAmount.toLocaleString("en-IN")}`,
    "",
    "Participant Breakdown:",
    ...lines,
  ].join("\n");
}
