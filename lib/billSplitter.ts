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
  isFullySettled: boolean;
}

export function splitBillEqually(
  title: string,
  totalAmount: number,
  participants: Array<Omit<BillParticipant, "amount">>
): BillSplitSummary {
  const safeTotal = Number.isFinite(totalAmount) && totalAmount > 0
    ? Math.round(totalAmount * 100) / 100
    : 0;
  const count = Math.max(participants.length, 1);
  const share = Math.round((safeTotal / count) * 100) / 100;

  const calculated: BillParticipant[] = participants.map((p, idx) => {
    // Handle remainder on last participant so total matches exactly
    const amount = idx === participants.length - 1
      ? Math.round((safeTotal - share * (participants.length - 1)) * 100) / 100
      : share;

    return {
      ...p,
      amount,
      percentage: safeTotal > 0 ? Math.round((amount / safeTotal) * 100) : 0,
    };
  });

  const settledAmount = calculated
    .filter((p) => p.isPaid)
    .reduce((sum, p) => sum + p.amount, 0);

  const remainingAmount = Math.max(0, safeTotal - settledAmount);

  return {
    title,
    totalAmount: safeTotal,
    mode: "equal",
    participants: calculated,
    settledAmount,
    remainingAmount,
    isFullySettled: remainingAmount <= 0.01,
  };
}

export function generateShareableSettlementText(
  billTitle: string,
  totalAmount: number,
  participants: BillParticipant[]
): string {
  const lines: string[] = [
    `FinanceOS split: ${billTitle.trim() || "Expense"}`,
    `Total: ₹${totalAmount.toLocaleString("en-IN")}`,
  ];

  participants.forEach((p) => {
    const status = p.isPaid ? "✅ Paid" : "⏳ Pending";
    lines.push(`• ${p.name}: ₹${p.amount.toLocaleString("en-IN")} (${status})`);
  });

  return lines.join("\n");
}

