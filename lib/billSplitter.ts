export type SplitMode = "equal" | "exact" | "percent";

export interface BillParticipant {
  id: string;
  name: string;
  upiId?: string;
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
  const count = participants.length > 0 ? participants.length : 1;
  const share = Math.round((totalAmount / count) * 100) / 100;

  const calculated: BillParticipant[] = participants.map((p, idx) => {
    // Handle remainder on last participant so total matches exactly
    const amount = idx === participants.length - 1
      ? Math.round((totalAmount - share * (participants.length - 1)) * 100) / 100
      : share;

    return {
      ...p,
      amount,
      percentage: Math.round((amount / totalAmount) * 100),
    };
  });

  const settledAmount = calculated
    .filter((p) => p.isPaid)
    .reduce((sum, p) => sum + p.amount, 0);

  const remainingAmount = Math.max(0, totalAmount - settledAmount);

  return {
    title,
    totalAmount,
    mode: "equal",
    participants: calculated,
    settledAmount,
    remainingAmount,
    isFullySettled: remainingAmount <= 0.01,
  };
}

export function generateUpiDeepLink(params: {
  upiId: string;
  payeeName: string;
  amount: number;
  note?: string;
}): string {
  const { upiId, payeeName, amount, note = "Bill Split via FinanceOS" } = params;
  const encodedName = encodeURIComponent(payeeName.trim());
  const encodedNote = encodeURIComponent(note.trim());
  const formattedAmount = amount.toFixed(2);

  return `upi://pay?pa=${upiId.trim()}&pn=${encodedName}&am=${formattedAmount}&cu=INR&tn=${encodedNote}`;
}

export function generateShareableSettlementText(
  billTitle: string,
  totalAmount: number,
  myUpiId: string,
  myName: string,
  participants: BillParticipant[]
): string {
  const lines: string[] = [
    `🧾 *FinanceOS Bill Split: ${billTitle}*`,
    `Total: ₹${totalAmount.toLocaleString("en-IN")}`,
    `--------------------------------`,
  ];

  participants.forEach((p) => {
    const status = p.isPaid ? "✅ Paid" : "⏳ Pending";
    lines.push(`• ${p.name}: ₹${p.amount.toLocaleString("en-IN")} (${status})`);
  });

  lines.push(`--------------------------------`);
  lines.push(`Pay via UPI to ${myName}:`);
  lines.push(generateUpiDeepLink({ upiId: myUpiId, payeeName: myName, amount: 0, note: billTitle }));

  return lines.join("\n");
}

