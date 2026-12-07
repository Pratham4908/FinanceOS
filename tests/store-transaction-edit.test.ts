import { useFinanceStore } from "../lib/store";
import type { Account, Transaction } from "../lib/types";

const bank = (id: string, balance: number): Account => ({
  id,
  name: id,
  institution: "Local",
  type: "bank",
  balance,
  connected: false,
});

const expense: Transaction = {
  id: "expense-1",
  accountId: "a1",
  amount: 100,
  type: "expense",
  category: "Food",
  date: "2026-10-01T12:00:00.000Z",
  source: "manual",
};

describe("balance-safe transaction edits", () => {
  beforeEach(() => {
    useFinanceStore.setState({
      accounts: [bank("a1", 900), bank("a2", 500)],
      archivedAccounts: [],
      transactions: [expense],
      recurring: [],
      savingsSweeps: [],
    });
  });

  it("reverses the old expense and applies the changed amount and account", () => {
    useFinanceStore.getState().updateTransaction("expense-1", {
      amount: 40,
      accountId: "a2",
      merchant: "Cafe",
    });

    const state = useFinanceStore.getState();
    expect(state.accounts.find((account) => account.id === "a1")?.balance).toBe(1000);
    expect(state.accounts.find((account) => account.id === "a2")?.balance).toBe(460);
    expect(state.transactions[0]).toMatchObject({ id: "expense-1", amount: 40, accountId: "a2", merchant: "Cafe" });
  });

  it("reverses and reapplies a transfer when its direction changes", () => {
    const transfer: Transaction = {
      id: "transfer-1",
      accountId: "a1",
      destinationAccountId: "a2",
      amount: 30,
      type: "transfer",
      category: "Transfer",
      date: "2026-10-01T12:00:00.000Z",
      source: "manual",
    };
    useFinanceStore.setState({
      accounts: [bank("a1", 970), bank("a2", 530)],
      transactions: [transfer],
    });

    useFinanceStore.getState().updateTransaction("transfer-1", {
      amount: 50,
      accountId: "a2",
      destinationAccountId: "a1",
    });

    const state = useFinanceStore.getState();
    expect(state.accounts.find((account) => account.id === "a1")?.balance).toBe(1050);
    expect(state.accounts.find((account) => account.id === "a2")?.balance).toBe(450);
    expect(state.transactions[0]).toMatchObject({ id: "transfer-1", amount: 50, accountId: "a2", destinationAccountId: "a1" });
  });
});
