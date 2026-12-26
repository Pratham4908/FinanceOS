import { Account, Asset, FixedDeposit, Liability, Transaction } from "./types";

export const safeNumber = (value: unknown): number => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

// Older records without a currency were entered in the app's INR ledger.
export const isInrCurrency = (currency?: string | null): boolean =>
  currency == null || (typeof currency === "string" && (!currency.trim() || currency.trim().toUpperCase() === "INR"));

export const hasNonInrRecords = (...groups: { currency?: string | null }[][]): boolean =>
  groups.some(records => records.some(record => !isInrCurrency(record.currency)));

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

const GENERIC_REVERSAL_CATEGORIES = new Set(["", "reversal", "reversal / refund", "refund", "other"]);
const GENERIC_REVERSAL_MERCHANTS = new Set(["", "reversal credit", "transaction reversal", "reversal"]);

export function resolveReversalTargetCategory(
  rev: Transaction,
  expenseTxns: Transaction[],
  remainingByCat: Record<string, number>
): string | null {
  const explicitCat = (rev.category || "").trim();
  const explicitLower = explicitCat.toLowerCase();
  if (!GENERIC_REVERSAL_CATEGORIES.has(explicitLower) && (remainingByCat[explicitCat] || 0) > 0) {
    return explicitCat;
  }
  const sub = (rev.subcategory || "").trim();
  if (sub && !GENERIC_REVERSAL_CATEGORIES.has(sub.toLowerCase()) && (remainingByCat[sub] || 0) > 0) {
    return sub;
  }

  const revAmt = Math.abs(safeNumber(rev.amount));
  const revMerchant = (rev.merchant || "").trim().toLowerCase();
  const hasSpecificMerchant = revMerchant.length >= 3 && !GENERIC_REVERSAL_MERCHANTS.has(revMerchant);

  const matches = new Set<string>();
  for (const exp of expenseTxns) {
    const expCat = (exp.category || "Other").trim() || "Other";
    const available = remainingByCat[expCat] || 0;
    if (available <= 0) continue;

    if (!rev.accountId || exp.accountId !== rev.accountId) continue;
    if (new Date(exp.date).getTime() > new Date(rev.date).getTime()) continue;
    const expAmt = Math.abs(safeNumber(exp.amount));
    if (expAmt + 0.005 < revAmt) continue;
    const expMerchant = (exp.merchant || "").trim().toLowerCase();
    if (hasSpecificMerchant && (!expMerchant || !(expMerchant.includes(revMerchant) || revMerchant.includes(expMerchant)))) continue;
    matches.add(expCat);
  }
  return matches.size === 1 ? [...matches][0] : null;
}

export function summarizeCashflowPeriod(transactions: Transaction[]) {
  let grossIncome = 0;
  let grossExpenses = 0;
  let totalReversals = 0;
  const expenseTxns: Transaction[] = [];
  const reversalTxns: Transaction[] = [];
  const byCategory: Record<string, number> = {};
  const byAccount: Record<string, number> = {};

  for (const t of transactions) {
    const amt = Math.abs(safeNumber(t.amount));
    if (amt <= 0) continue;
    if (isIncomeCashflowTransaction(t)) {
      grossIncome += amt;
    }
    if (isExpenseCashflowTransaction(t)) {
      grossExpenses += amt;
      expenseTxns.push(t);
      const cat = (t.category || "Other").trim() || "Other";
      byCategory[cat] = round2((byCategory[cat] || 0) + amt);
      if (t.accountId) {
        byAccount[t.accountId] = round2((byAccount[t.accountId] || 0) + amt);
      }
    } else if (t.type === "refund" && isReversalTransaction(t)) {
      reversalTxns.push(t);
    }
  }

  for (const rev of reversalTxns) {
    let remainingRev = Math.abs(safeNumber(rev.amount));
    const matchedCat = resolveReversalTargetCategory(rev, expenseTxns, byCategory);
    if (matchedCat && byCategory[matchedCat]) {
      const deduct = Math.min(byCategory[matchedCat], remainingRev);
      byCategory[matchedCat] = round2(byCategory[matchedCat] - deduct);
      remainingRev = round2(remainingRev - deduct);
      totalReversals += deduct;
      if (rev.accountId && byAccount[rev.accountId]) {
        byAccount[rev.accountId] = round2(Math.max(0, byAccount[rev.accountId] - deduct));
      }
    }
  }

  for (const key of Object.keys(byCategory)) {
    if (byCategory[key] <= 0) delete byCategory[key];
  }
  for (const key of Object.keys(byAccount)) {
    if (byAccount[key] <= 0) delete byAccount[key];
  }

  return {
    income: round2(grossIncome),
    expenses: round2(Math.max(0, grossExpenses - totalReversals)),
    grossExpenses: round2(grossExpenses),
    reversals: round2(totalReversals),
    byCategory,
    byAccount,
    reversalTargetCategory: (rev: Transaction) => resolveReversalTargetCategory(rev, expenseTxns, byCategory),
  };
}

export const monthlyCashFlow = (
  transactions: Transaction[],
  month = new Date()
) => {
  const inMonth = transactions.filter((t) => isSameLocalMonth(t.date, month));
  const summary = summarizeCashflowPeriod(inMonth);
  return {
    income: summary.income,
    expenses: summary.expenses,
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
