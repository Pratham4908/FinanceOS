import { Account, Asset, Liability, Transaction } from "./types";

const safeNumber = (value: unknown): number => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

export const totalAssets = (accounts: Account[], assets: Asset[]) =>
  accounts
    .filter(a => a.type !== "credit_card")
    .reduce((sum, a) => sum + Math.max(safeNumber(a.balance), 0), 0) +
  assets.reduce((sum, a) => sum + safeNumber(a.currentValue), 0);

export const totalLiabilities = (
  accounts: Account[],
  liabilities: Liability[]
) =>
  accounts
    .filter(a => a.type === "credit_card")
    .reduce((sum, a) => sum + Math.max(-safeNumber(a.balance), 0), 0) +
  liabilities.reduce((sum, l) => sum + safeNumber(l.outstandingAmount), 0);

export const netWorth = (
  accounts: Account[],
  assets: Asset[],
  liabilities: Liability[]
) => totalAssets(accounts, assets) - totalLiabilities(accounts, liabilities);

export const isReversalTransaction = (t: Pick<Transaction, "type" | "category" | "tags">): boolean =>
  t.category === "Reversal" ||
  t.category === "Reversal / Refund" ||
  Boolean(t.tags?.includes("reversal"));

export const isIncomeCashflowTransaction = (t: Pick<Transaction, "type" | "category" | "tags">): boolean =>
  t.type === "income" || (t.type === "refund" && !isReversalTransaction(t));

export const monthlyCashFlow = (
  transactions: Transaction[],
  month = new Date()
) => {
  const y = month.getFullYear();
  const m = month.getMonth();

  return transactions.reduce(
    (out, t) => {
      const d = new Date(t.date);

      if (d.getFullYear() !== y || d.getMonth() !== m) return out;

      if (isIncomeCashflowTransaction(t)) {
        out.income += t.amount;
      }

      if (t.type === "expense" || t.type === "fee") {
        out.expenses += t.amount;
      }

      return out;
    },
    { income: 0, expenses: 0 }
  );
};

export const formatINR = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);

export const formatCompactINR = (value: number) => {
  const abs = Math.abs(value);
  const sign = value < 0 ? "-" : "";

  if (abs >= 10000000) {
    return `${sign}₹${(abs / 10000000).toFixed(2)}Cr`;
  }

  if (abs >= 100000) {
    return `${sign}₹${(abs / 100000).toFixed(2)}L`;
  }

  if (abs >= 1000) {
    return `${sign}₹${(abs / 1000).toFixed(1)}K`;
  }

  return formatINR(value);
};

export const compact = formatCompactINR;

export const formatLakhCrore = (value: number, hide = false): string => {
  if (hide) return "₹ ••••••";
  return formatCompactINR(value);
};

export const formatCurrency = (value: number, hide = false): string => {
  if (hide) return "₹ ••••••";
  return formatINR(value);
};

export const toLocalDateKey = (value: Date | string = new Date()): string => {
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
    const d = new Date(trimmed);
    if (Number.isNaN(d.getTime())) return "";
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }
  if (Number.isNaN(value.getTime())) return "";
  const y = value.getFullYear();
  const m = String(value.getMonth() + 1).padStart(2, "0");
  const day = String(value.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

export const isSameLocalMonth = (value: Date | string, ref: Date = new Date()): boolean => {
  const key = toLocalDateKey(value);
  const refKey = toLocalDateKey(ref);
  if (!key || !refKey) return false;
  return key.slice(0, 7) === refKey.slice(0, 7);
};

export const formatDateIndian = (date: Date | string): string => {
  const d = typeof date === "string" ? new Date(date) : date;
  if (isNaN(d.getTime())) return "N/A";
  return d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

/**
 * Applies the financial effect of a transaction to account balances.
 *
 * Normal account convention:
 * income/refund/sale       -> balance increases
 * expense/fee/buy/payment  -> balance decreases
 *
 * Transfers and liability payments can use destinationAccountId:
 * source account decreases and destination account increases.
 */
export const applyTransactionToAccounts = (
  accounts: Account[],
  transaction: Transaction
): Account[] => {
  const amount = Math.abs(transaction.amount);

  if (!amount) return accounts;

  const destinationId = transaction.destinationAccountId;

  return accounts.map(account => {
    if (account.id === transaction.accountId) {
      let delta = 0;

      switch (transaction.type) {
        case "income":
        case "refund":
        case "investment_sell":
          delta = amount;
          break;

        case "expense":
        case "fee":
        case "investment_buy":
        case "liability_payment":
          delta = -amount;
          break;

        case "transfer":
          delta = -amount;
          break;
      }

      return {
        ...account,
        balance: account.balance + delta,
      };
    }

    if (
      destinationId &&
      account.id === destinationId &&
      (transaction.type === "transfer" ||
        transaction.type === "liability_payment")
    ) {
      return {
        ...account,
        balance: account.balance + amount,
      };
    }

    return account;
  });
};
