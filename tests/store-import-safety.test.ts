import { useFinanceStore } from "../lib/store";
import { Account } from "../lib/types";

const account = (id: string): Account => ({
  id,
  name: `Account ${id}`,
  institution: "Local",
  type: "bank",
  balance: 1000,
  connected: false,
});

describe("store import and account deletion safety", () => {
  beforeEach(() => {
    useFinanceStore.setState({
      accounts: [account("a1"), account("a2")],
      archivedAccounts: [],
      transactions: [],
      recurring: [],
      savingsSweeps: [],
    });
  });

  it("requires an existing account when multiple accounts are present", () => {
    const importTransactions = useFinanceStore.getState().importTransactions;
    const base = { date: "2026-10-01", type: "expense" as const, amount: 25, category: "Food" };

    expect(importTransactions([base])).toBe(0);
    expect(importTransactions([{ ...base, accountId: "missing" }])).toBe(0);
    expect(importTransactions([{ ...base, accountId: "a2" }])).toBe(1);
    expect(useFinanceStore.getState().transactions[0].accountId).toBe("a2");
  });

  it("rejects unsafe import amounts and transaction types", () => {
    const importTransactions = useFinanceStore.getState().importTransactions;
    expect(importTransactions([
      { accountId: "a1", date: "2026-10-01", type: "expense", amount: 0, category: "Food" },
      { accountId: "a1", date: "2026-10-01", type: "unknown" as any, amount: 25, category: "Food" },
      { accountId: "a1", date: "not-a-date", type: "expense", amount: 25, category: "Food" },
    ])).toBe(0);
    expect(useFinanceStore.getState().transactions).toHaveLength(0);
  });

  it("does not delete an account that still owns ledger transactions", () => {
    useFinanceStore.setState({
      transactions: [{
        id: "tx1",
        accountId: "a1",
        amount: 25,
        type: "expense",
        category: "Food",
        date: "2026-10-01",
        source: "manual",
      }],
    });

    expect(useFinanceStore.getState().deleteAccount("a1")).toBe(false);
    expect(useFinanceStore.getState().accounts.some((item) => item.id === "a1")).toBe(true);
  });

  it("archives an account with history without removing its transactions, and can restore it", () => {
    const transaction = {
      id: "tx-archive",
      accountId: "a1",
      amount: 25,
      type: "expense" as const,
      category: "Food",
      date: "2026-10-01",
      source: "manual" as const,
    };
    useFinanceStore.setState({ transactions: [transaction] });

    expect(useFinanceStore.getState().archiveAccount("a1")).toBe(true);
    expect(useFinanceStore.getState().accounts.some((item) => item.id === "a1")).toBe(false);
    expect(useFinanceStore.getState().archivedAccounts.some((item) => item.id === "a1")).toBe(true);
    expect(useFinanceStore.getState().transactions).toEqual([transaction]);

    expect(useFinanceStore.getState().restoreAccount("a1")).toBe(true);
    expect(useFinanceStore.getState().accounts.some((item) => item.id === "a1")).toBe(true);
    expect(useFinanceStore.getState().archivedAccounts).toHaveLength(0);
    expect(useFinanceStore.getState().transactions).toEqual([transaction]);
  });

  it("does not archive accounts used by recurring or savings automation", () => {
    useFinanceStore.setState({
      recurring: [{ id: "rule-a1", accountId: "a1" } as any],
    });
    expect(useFinanceStore.getState().archiveAccount("a1")).toBe(false);
    expect(useFinanceStore.getState().accounts.some((item) => item.id === "a1")).toBe(true);

    useFinanceStore.setState({ recurring: [], savingsSweepSourceAccountId: "a1" });
    expect(useFinanceStore.getState().archiveAccount("a1")).toBe(false);
    expect(useFinanceStore.getState().accounts.some((item) => item.id === "a1")).toBe(true);
  });
});
