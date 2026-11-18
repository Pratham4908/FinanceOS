import { csvToTransactions, parseCSVLine, validateBackup } from "../lib/io";

describe("FinanceOS data import formats", () => {
  it("parses quoted CSV values and requires transaction columns", () => {
    const rows = csvToTransactions(
      '\uFEFFDate,Type,Amount,Category,Merchant\r\n2026-09-14,expense,125.50,Food,"Cafe, South"'
    );

    expect(rows).toEqual([
      {
        date: "2026-09-14",
        type: "expense",
        amount: 125.5,
        category: "Food",
        merchant: "Cafe, South",
      },
    ]);
    expect(csvToTransactions("name,amount\nFood,10")).toEqual([]);
  });

  it("preserves escaped quotes in CSV fields", () => {
    expect(parseCSVLine('2026-09-14,"Cafe ""Central"", Pune"')).toEqual([
      "2026-09-14",
      'Cafe "Central", Pune',
    ]);
  });

  it("rejects malformed amounts, transaction types, dates and unsupported columns", () => {
    expect(csvToTransactions("date,type,amount,category\n2026-09-14,expense,not-money,Food")).toEqual([]);
    expect(csvToTransactions("date,type,amount,category\n2026-09-14,unknown,12,Food")).toEqual([]);
    expect(csvToTransactions("date,type,amount,category\nyesterday,expense,12,Food")).toEqual([]);
    expect(csvToTransactions("date,type,amount,category,rawPayload\n2026-09-14,expense,12,Food,secret")).toEqual([]);
  });

  it("rejects oversized CSV imports and extra columns in individual rows", () => {
    expect(csvToTransactions("date,type,amount,category\n2026-09-14,expense,12,Food,extra")).toEqual([]);
    expect(csvToTransactions(`date,type,amount,category\n${"x".repeat(10 * 1024 * 1024 + 1)}`)).toEqual([]);
  });

  it("accepts a structured backup with valid top-level records", () => {
    expect(
      validateBackup({
        schemaVersion: 2,
        accounts: [{ id: "account-1", type: "savings", balance: 500 }],
        transactions: [{ date: "2026-09-14", type: "expense", amount: 125, category: "Food" }],
      })
    ).toBe(true);
  });

  it("rejects invalid versions and malformed account or transaction records", () => {
    expect(validateBackup({ schemaVersion: 0, accounts: [], transactions: [] })).toBe(false);
    expect(validateBackup({ schemaVersion: 1, accounts: [{ id: "a" }], transactions: [] })).toBe(false);
    expect(
      validateBackup({
        schemaVersion: 1,
        accounts: [{ id: "a", type: "savings", balance: 500 }],
        transactions: [{ date: "yesterday", type: "expense", amount: "bad", category: "Food" }],
      })
    ).toBe(false);
  });

  it("rejects unsupported transaction types and malformed optional collections", () => {
    expect(validateBackup({
      schemaVersion: 2,
      accounts: [],
      transactions: [{ date: "2026-09-14", type: "pretend", amount: 125, category: "Food" }],
    })).toBe(false);
    expect(validateBackup({ schemaVersion: 2, accounts: [], transactions: [], assets: "invalid" })).toBe(false);
    expect(validateBackup({
      schemaVersion: 2,
      accounts: [],
      transactions: [{ date: "2026-09-14", type: "expense", amount: 0, category: "Food" }],
    })).toBe(false);
  });
});
