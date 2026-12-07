import {
  filterTransactions,
  getTransactionDisplaySign,
  getTransactionWeekKey,
  getTransactionWeekLabel,
  transactionCashFlowDirection,
} from "../lib/transactionFilters";
import { Account, Transaction } from "../lib/types";

const transaction = (overrides: Partial<Transaction> & Pick<Transaction, "id" | "date">): Transaction => ({
  accountId: "account-1",
  amount: 250,
  type: "expense",
  category: "Food",
  paymentMethod: "UPI",
  source: "manual",
  ...overrides,
});

const localDate = (month: number, day: number) => new Date(2026, month, day, 12).toISOString();

describe("transaction filters", () => {
  const now = new Date(2026, 10, 9, 12);
  const transactions = [
    transaction({ id: "recent-food", date: localDate(10, 8), merchant: "Green Bowl", note: "team lunch" }),
    transaction({ id: "today-coffee", date: localDate(10, 9), merchant: "Coffee House", category: "Dining", amount: 420 }),
    transaction({ id: "older-food", date: localDate(9, 30), merchant: "Market", paymentMethod: "Cash" }),
    transaction({ id: "future-food", date: localDate(10, 10), merchant: "Future booking" }),
    transaction({ id: "recent-income", date: localDate(10, 7), type: "income", category: "Salary", merchant: "Acme" }),
  ];

  it("combines category, transaction type, and text search", () => {
    const results = filterTransactions(transactions, {
      category: "food",
      type: "upi",
      query: "TEAM LUNCH",
    }, now);

    expect(results.map(({ id }) => id)).toEqual(["recent-food"]);
  });

  it("includes refunds as credits and fees as debits in the income and expense filters", () => {
    const rows = [
      transaction({ id: "refund", type: "refund", date: localDate(10, 8) }),
      transaction({ id: "fee", type: "fee", date: localDate(10, 8) }),
      transaction({ id: "transfer", type: "transfer", destinationAccountId: "account-2", date: localDate(10, 8) }),
    ];

    expect(filterTransactions(rows, { type: "income" }, now).map(({ id }) => id)).toEqual(["refund"]);
    expect(filterTransactions(rows, { type: "expense" }, now).map(({ id }) => id)).toEqual(["fee"]);
  });

  it("filters by calendar date ranges and excludes future dates", () => {
    const results = filterTransactions(transactions, { dateRange: "7days" }, now);

    expect(results.map(({ id }) => id)).toEqual(["today-coffee", "recent-food", "recent-income"]);
  });

  it("searches merchant, payment method, note, category, and amount", () => {
    expect(filterTransactions(transactions, { query: "green bowl" }, now).map(({ id }) => id)).toEqual(["recent-food"]);
    expect(filterTransactions(transactions, { query: "upi" }, now)).toHaveLength(4);
    expect(filterTransactions(transactions, { query: "420" }, now).map(({ id }) => id)).toEqual(["today-coffee"]);
  });

  it("keeps matching week numbers separate by year and labels them clearly", () => {
    const lastYear = transaction({ id: "last-year-week-one", date: new Date(2025, 0, 3, 12).toISOString() });
    const thisYear = transaction({ id: "this-year-week-one", date: new Date(2026, 0, 3, 12).toISOString() });

    expect(getTransactionWeekKey(lastYear.date)).toBe("2025-W01");
    expect(getTransactionWeekKey(thisYear.date)).toBe("2026-W01");
    expect(getTransactionWeekLabel("2026-W01")).toBe("W01 · 2026");
    expect(filterTransactions([lastYear, thisYear], { selectedWeek: "2025-W01" }, now).map(({ id }) => id)).toEqual(["last-year-week-one"]);
  });

  it("searches account names, institutions, references, and transaction IDs", () => {
    const tx = transaction({ id: "record-123", externalId: "bank-ref-456", accountId: "checking", date: localDate(10, 8) });
    const accounts: Account[] = [{
      id: "checking",
      name: "Everyday account",
      institution: "North Bank",
      type: "bank",
      balance: 0,
      connected: false,
    }];
    const search = (query: string) => filterTransactions([tx], { query }, now, accounts);

    expect(search("Everyday account")).toHaveLength(1);
    expect(search("North Bank")).toHaveLength(1);
    expect(search("bank-ref-456")).toHaveLength(1);
    expect(search("record-123")).toHaveLength(1);
  });

  it("returns no week key for an invalid date", () => {
    expect(getTransactionWeekKey("not-a-date")).toBeNull();
  });

  it("keeps invalid dates at the end without breaking results", () => {
    const withInvalidDate = [...transactions, transaction({ id: "invalid-date", date: "not-a-date" })];

    expect(filterTransactions(withInvalidDate, {}, now).at(-1)?.id).toBe("invalid-date");
  });

  it("classifies credited inflows (income, refund, investment_sell, credit/cr) with + sign and transfers with swap prefix", () => {
    for (const type of ["income", "refund", "investment_sell", "credit", "Credit", "CR", "credited"] as const) {
      expect(transactionCashFlowDirection({ type })).toBe("income");
      expect(getTransactionDisplaySign({ type })).toEqual({ kind: "income", prefix: "+" });
    }

    expect(transactionCashFlowDirection({ type: "transfer" })).toBeNull();
    expect(getTransactionDisplaySign({ type: "transfer" })).toEqual({ kind: "transfer", prefix: "⇄ " });

    for (const type of ["expense", "fee", "liability_payment", "investment_buy", "debit", "DR", "debited"] as const) {
      expect(transactionCashFlowDirection({ type })).toBe("expense");
      expect(getTransactionDisplaySign({ type })).toEqual({ kind: "expense", prefix: "-" });
    }
  });
});
