import { Account, Asset, FixedDeposit, Liability, Transaction } from "./types";

export const safeNumber = (value: unknown): number => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

export const round2 = (value: unknown): number => {
  const n = safeNumber(value);
  const rounded = Math.round((n + Math.sign(n) * Number.EPSILON) * 100) / 100;
  return Object.is(rounded, -0) ? 0 : rounded;
};

export type HoldingValuationInput = {
  quantity: number;
  currentPrice: number;
};

export const totalAssets = (
  accounts: Account[],
  assets: Asset[],
  holdings: HoldingValuationInput[] = [],
  fixedDeposits: Pick<FixedDeposit, "depositAmount">[] = []
) => {
  const accountAssets = accounts.reduce((sum, a) => {
    const bal = safeNumber(a.balance);
    if (a.type === "credit_card") {
      // Positive credit card balance represents a credit/overpayment in the user's favor
      return sum + Math.max(bal, 0);
    }
    return sum + Math.max(bal, 0);
  }, 0);

  const physicalAndTrackedAssets = assets.reduce(
    (sum, a) => sum + safeNumber(a.currentValue),
    0
  );

  const holdingAssets = holdings.reduce(
    (sum, h) => sum + Math.max(safeNumber(h.quantity) * safeNumber(h.currentPrice), 0),
    0
  );

  const fdAssets = fixedDeposits.reduce(
    (sum, fd) => sum + Math.max(safeNumber(fd.depositAmount), 0),
    0
  );

  return round2(accountAssets + physicalAndTrackedAssets + holdingAssets + fdAssets);
};

export const totalLiabilities = (
  accounts: Account[],
  liabilities: Liability[]
) => {
  const cardAndOverdraftDebt = accounts.reduce((sum, a) => {
    const bal = safeNumber(a.balance);
    // Negative balance on credit cards OR bank/wallet overdrafts is owed liability
    return sum + Math.max(-bal, 0);
  }, 0);

  const loanDebt = liabilities.reduce(
    (sum, l) => sum + Math.max(safeNumber(l.outstandingAmount), 0),
    0
  );

  return round2(cardAndOverdraftDebt + loanDebt);
};

export const netWorth = (
  accounts: Account[],
  assets: Asset[],
  liabilities: Liability[],
  holdings: HoldingValuationInput[] = [],
  fixedDeposits: Pick<FixedDeposit, "depositAmount">[] = []
) =>
  round2(
    totalAssets(accounts, assets, holdings, fixedDeposits) -
      totalLiabilities(accounts, liabilities)
  );

export const consolidatedNetWorth = (params: {
  accounts: Account[];
  assets: Asset[];
  liabilities: Liability[];
  holdings?: HoldingValuationInput[];
  fixedDeposits?: Pick<FixedDeposit, "depositAmount">[];
}) =>
  netWorth(
    params.accounts,
    params.assets,
    params.liabilities,
    params.holdings ?? [],
    params.fixedDeposits ?? []
  );

export const parseLedgerDate = (value: Date | string | undefined): Date | null => {
  if (!value) return null;
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }
  const trimmed = String(value).trim();
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (dateOnly) {
    const year = Number(dateOnly[1]);
    const month = Number(dateOnly[2]);
    const day = Number(dateOnly[3]);
    const d = new Date(year, month - 1, day);
    if (d.getFullYear() !== year || d.getMonth() !== month - 1 || d.getDate() !== day) {
      return null;
    }
    return d;
  }
  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

export const isReversalTransaction = (t: Pick<Transaction, "type" | "category" | "tags">): boolean =>
  t.category === "Reversal" ||
  t.category === "Reversal / Refund" ||
  Boolean(t.tags?.includes("reversal"));

export const isIncomeCashflowTransaction = (t: Pick<Transaction, "type" | "category" | "tags">): boolean =>
  t.type === "income" || (t.type === "refund" && !isReversalTransaction(t));

export const isExpenseCashflowTransaction = (t: Pick<Transaction, "type">): boolean =>
  t.type === "expense" || t.type === "fee";

export const monthlyCashFlow = (
  transactions: Transaction[],
  month = new Date()
) => {
  const out = transactions.reduce(
    (acc, t) => {
      if (!isSameLocalMonth(t.date, month)) return acc;
      const amt = Math.abs(safeNumber(t.amount));
      if (isIncomeCashflowTransaction(t)) {
        acc.income += amt;
      }
      if (isExpenseCashflowTransaction(t)) {
        acc.expenses += amt;
      }
      return acc;
    },
    { income: 0, expenses: 0 }
  );
  return {
    income: round2(out.income),
    expenses: round2(out.expenses),
  };
};

export const formatINR = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(safeNumber(value));

export const formatCompactINR = (value: number) => {
  const n = safeNumber(value);
  const abs = Math.abs(n);
  const sign = n < 0 ? "-" : "";

  if (abs >= 10000000) {
    return `${sign}₹${(abs / 10000000).toFixed(2)}Cr`;
  }

  if (abs >= 100000) {
    return `${sign}₹${(abs / 100000).toFixed(2)}L`;
  }

  if (abs >= 1000) {
    return `${sign}₹${(abs / 1000).toFixed(1)}K`;
  }

  return formatINR(n);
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
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      const valid = parseLedgerDate(trimmed);
      return valid ? trimmed : "";
    }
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
  const d = parseLedgerDate(date);
  if (!d) return "N/A";
  return d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

/**
 * Applies the financial effect of a transaction to account balances using 2-decimal precision.
 */
export const applyTransactionToAccounts = (
  accounts: Account[],
  transaction: Transaction,
  direction: 1 | -1 = 1
): Account[] => {
  const amount = round2(Math.abs(safeNumber(transaction.amount)));
  if (!amount) return accounts;

  const destinationId = transaction.destinationAccountId;
  const isTransferLike =
    transaction.type === "transfer" || transaction.type === "liability_payment";

  return accounts.map((account) => {
    let delta = 0;

    if (account.id === transaction.accountId) {
      switch (transaction.type) {
        case "income":
        case "refund":
        case "investment_sell":
          delta += amount;
          break;

        case "expense":
        case "fee":
        case "investment_buy":
        case "liability_payment":
        case "transfer":
          delta -= amount;
          break;
      }
    }

    if (destinationId && account.id === destinationId && isTransferLike && destinationId !== transaction.accountId) {
      delta += amount;
    }

    if (delta === 0) return account;
    return {
      ...account,
      balance: round2(safeNumber(account.balance) + delta * direction),
    };
  });
};
