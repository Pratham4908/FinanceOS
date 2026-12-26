export type InvestmentTxn = {
  id: string;
  holdingId: string;
  date: string;
  type: "buy" | "sell" | "dividend" | "fee";
  quantity: number;
  price: number;
  fees: number;
  note?: string;
};

export function signedCashFlow(t: InvestmentTxn) {
  const qty = Math.max(0, Number(t.quantity || 0));
  const price = Math.max(0, Number(t.price || 0));
  const fees = Math.max(0, Number(t.fees || 0));
  const gross = qty * price;
  if (t.type === "buy") return -(gross + fees);
  if (t.type === "sell") return gross - fees;
  if (t.type === "dividend") {
    const divAmount = qty > 0 ? gross : price;
    return divAmount - fees;
  }
  return -fees;
}

export function cashFlowForHolding(txns: InvestmentTxn[], currentQuantity: number, currentPrice: number) {
  const flows = txns.map((t) => ({ date: t.date, amount: signedCashFlow(t) }));
  if (currentQuantity > 0) flows.push({ date: new Date().toISOString(), amount: currentQuantity * currentPrice });
  return flows;
}

export function validateInvestmentTxn(t: Partial<InvestmentTxn>) {
  return (
    !!t.holdingId &&
    !!t.date &&
    !!t.type &&
    Number(t.quantity || 0) >= 0 &&
    Number(t.price || 0) >= 0 &&
    Number(t.fees || 0) >= 0
  );
}

export function validHoldingInventory(txns: InvestmentTxn[]): boolean {
  let quantity = 0;
  const ordered = [...txns].sort((a, b) =>
    new Date(a.date).getTime() - new Date(b.date).getTime() ||
      (a.type === "buy" ? 0 : 1) - (b.type === "buy" ? 0 : 1) || a.id.localeCompare(b.id)
  );
  for (const txn of ordered) {
    if (!Number.isFinite(new Date(txn.date).getTime()) ||
      !Number.isFinite(txn.quantity) || txn.quantity < 0) return false;
    if (txn.type === "buy") quantity += txn.quantity;
    if (txn.type === "sell") quantity -= txn.quantity;
    if (quantity < -0.00000001) return false;
  }
  return true;
}

/**
 * Replays all chronological ledger events for a single holding so edits and deletions
 * compute exact weighted-average cost (including brokerage/fees) without stale state drift.
 */
export function replayHoldingTransactions(
  txnsForHolding: InvestmentTxn[],
  fallbackAverageCost = 0
): { quantity: number; averageCost: number; realizedPnl: number } {
  const ordered = [...txnsForHolding].sort((a, b) => {
    const ta = new Date(a.date).getTime();
    const tb = new Date(b.date).getTime();
    if (Number.isFinite(ta) && Number.isFinite(tb) && ta !== tb) return ta - tb;
    return (a.type === "buy" ? 0 : 1) - (b.type === "buy" ? 0 : 1) ||
      String(a.id).localeCompare(String(b.id));
  });

  let quantity = 0;
  let averageCost = Math.max(0, Number(fallbackAverageCost || 0));
  let realizedPnl = 0;

  for (const txn of ordered) {
    const q = Math.max(0, Number(txn.quantity || 0));
    const p = Math.max(0, Number(txn.price || 0));
    const f = Math.max(0, Number(txn.fees || 0));

    if (txn.type === "buy" && q > 0) {
      const existingCost = quantity * averageCost;
      const buyCost = q * p + f;
      const nextQty = quantity + q;
      averageCost = nextQty > 0 ? Number(((existingCost + buyCost) / nextQty).toFixed(4)) : averageCost;
      quantity = Number(nextQty.toFixed(8));
    } else if (txn.type === "sell" && q > 0) {
      const soldQty = Math.min(quantity, q);
      if (soldQty > 0) {
        realizedPnl += soldQty * (p - averageCost) - f;
      }
      quantity = Number(Math.max(0, quantity - q).toFixed(8));
    } else if (txn.type === "dividend") {
      const divAmount = (q > 0 ? q * p : p) - f;
      realizedPnl += divAmount;
    } else if (txn.type === "fee") {
      realizedPnl -= f;
    }
  }

  return {
    quantity: Math.max(0, quantity),
    averageCost: Number(Math.max(0, averageCost).toFixed(4)),
    realizedPnl: Math.round(realizedPnl * 100) / 100,
  };
}
