import { filterTransactions } from "../lib/transactionFilters";
import { Transaction } from "../lib/types";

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

  it("filters by calendar date ranges and excludes future dates", () => {
    const results = filterTransactions(transactions, { dateRange: "7days" }, now);

    expect(results.map(({ id }) => id)).toEqual(["today-coffee", "recent-food", "recent-income"]);
  });

  it("searches merchant, payment method, note, category, and amount", () => {
    expect(filterTransactions(transactions, { query: "green bowl" }, now).map(({ id }) => id)).toEqual(["recent-food"]);
    expect(filterTransactions(transactions, { query: "upi" }, now)).toHaveLength(4);
    expect(filterTransactions(transactions, { query: "420" }, now).map(({ id }) => id)).toEqual(["today-coffee"]);
  });

  it("keeps invalid dates at the end without breaking results", () => {
    const withInvalidDate = [...transactions, transaction({ id: "invalid-date", date: "not-a-date" })];

    expect(filterTransactions(withInvalidDate, {}, now).at(-1)?.id).toBe("invalid-date");
  });
});
