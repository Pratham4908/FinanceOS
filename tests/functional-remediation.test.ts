import { diffStatementAgainstLedger, parseBankStatementCsv, parseStatementDate } from "../lib/statementImporter";
import { replayHoldingTransactions, validHoldingInventory } from "../lib/investmentLedger";
import { getRecurringOccurrencesInWindow } from "../lib/recurring";
import { xirr } from "../lib/xirr";
import { hasNonInrRecords, monthlyCashFlow } from "../lib/finance";
import { Transaction } from "../lib/types";
import { mapPayloadToDatabaseRow } from "../lib/syncEngine";

const tx: Transaction = {
  id: "t1", accountId: "a1", amount: 100, type: "expense",
  category: "Food", merchant: "Cafe", date: "2026-07-05T12:00:00Z",
  source: "sync", externalId: "finance-reference:123456"
};

describe("functional remediation", () => {
  it("leaves an unknown cloud revision to the database", () => {
    const row = mapPayloadToDatabaseRow("accounts", "local", { name: "Bank", currency: "INR" }, "user", 0);
    expect(row.client_version).toBeUndefined();
    expect(row.currency).toBe("INR");
  });
  it("rejects explicitly foreign statement amounts and flags mixed records", () => {
    const rejected: number[] = [];
    const rows = parseBankStatementCsv("Date,Narration,Debit,Currency\n2026-07-05,Cafe,100,USD\n2026-07-06,Shop,50,INR", n => rejected.push(n));
    expect(rows).toHaveLength(1);
    expect(rejected).toEqual([2]);
    const foreignHeader: number[] = [];
    expect(parseBankStatementCsv("Date,Narration,Amount USD,Type\n2026-07-05,Cafe,100,DR", n => foreignHeader.push(n))).toHaveLength(0);
    expect(foreignHeader).toEqual([2]);
    expect(hasNonInrRecords([{ currency: "inr" }], [{ currency: "USD" }])).toBe(true);
  });
  it("keeps ISO timestamps and reports ambiguous statement rows", () => {
    expect(parseStatementDate("2026-07-05T12:00:00Z")?.iso).toBe("2026-07-05T12:00:00.000Z");
    const rejected: number[] = [];
    const rows = parseBankStatementCsv("Date,Narration,Amount,Type\n2026-07-05,Cafe,100,DR\n2026-07-06,Shop,50,", n=>rejected.push(n));
    expect(rows).toHaveLength(1);
    expect(rejected).toEqual([3]);
  });

  it("does not match references on another account or unrelated merchants", () => {
    const rows = parseBankStatementCsv("Date,Narration,Debit,Credit,Reference\n2026-07-05,Cafe,100,,123456");
    expect(diffStatementAgainstLedger(rows, [tx], "a2").missingRows).toHaveLength(1);
    const unrelated = { ...tx, externalId: undefined, merchant: "Cinema" };
    expect(diffStatementAgainstLedger(rows, [unrelated], "a1").missingRows).toHaveLength(1);
  });

  it("rejects sales without sufficient units and orders equal-time buys first", () => {
    const buy = { id: "z", holdingId: "h", date: "2026-07-05", type: "buy" as const, quantity: 2, price: 10, fees: 0 };
    const sell = { ...buy, id: "a", type: "sell" as const, quantity: 3 };
    expect(validHoldingInventory([buy, sell])).toBe(false);
    expect(validHoldingInventory([buy, { ...sell, quantity: 1 }])).toBe(true);
    expect(replayHoldingTransactions([buy, { ...sell, quantity: 1 }]).quantity).toBe(1);
  });

  it("projects old weekly rules into the requested window", () => {
    const rows = getRecurringOccurrencesInWindow([{
      id: "r", name: "Bill", accountId: "a", amount: 10, type: "expense",
      category: "Other", frequency: "weekly", nextRun: "2000-01-01", active: true
    }], new Date(2026, 6, 1), new Date(2026, 6, 31));
    expect(rows.length).toBeGreaterThan(0);
  });

  it("leaves ambiguous reversals unallocated", () => {
    const reversal: Transaction = { ...tx, id: "r", type: "refund", amount: 50,
      category: "Reversal", merchant: "Reversal Credit", tags: ["reversal"], date: "2026-07-06T12:00:00Z" };
    const other = { ...tx, id: "t2", category: "Travel" };
    expect(monthlyCashFlow([tx, other, reversal], new Date(2026, 6, 10)).expenses).toBe(200);
  });

  it("does not present a single rate for multiple roots", () => {
    expect(xirr([
      { date: "2020-01-01", amount: -100 },
      { date: "2021-01-01", amount: 230 },
      { date: "2022-01-01", amount: -132 },
    ])).toBeNull();
  });
});
