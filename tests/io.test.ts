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
});
