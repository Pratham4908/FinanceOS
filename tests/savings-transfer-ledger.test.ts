import { useFinanceStore } from "../lib/store";
import { Account, Transaction } from "../lib/types";

const sourceAccount: Account = {
  id: "checking",
  name: "Checking",
  institution: "Local",
  type: "bank",
  balance: 50,
  connected: false,
};

const savingsAccount: Account = {
  id: "savings",
  name: "Savings Vault",
  institution: "Local",
  type: "bank",
  balance: 100,
  connected: false,
};

describe("month-end Savings transfers", () => {
  beforeEach(() => {
    const expense: Transaction = {
      id: "food-spend",
      accountId: "checking",
      amount: 25,
      type: "expense",
      category: "Food",
      date: "2026-07-10T12:00:00Z",
      source: "manual",
    };
    useFinanceStore.setState({
      accounts: [sourceAccount, savingsAccount],
      transactions: [expense],
      assets: [],
      liabilities: [],
      goals: [],
      recurring: [],
      snapshots: [],
      budgets: [
        { id: "food", category: "Food", monthlyLimit: 100, rollover: false, unusedAction: "transfer_to_savings" },
        { id: "travel", category: "Travel", monthlyLimit: 500, rollover: true, unusedAction: "carry_over" },
      ],
      savingsSweeps: [],
      savingsSweepSourceAccountId: "checking",
      savingsSweepDestinationAccountId: "savings",
      savingsSweepEnabledFromMonth: null,
    });
  });

  it("keeps automatic transfers off when accounts are saved", async () => {
    await useFinanceStore.getState().setSavingsSweepAccounts("checking", "savings");

    const state = useFinanceStore.getState();
    expect(state.savingsSweepEnabledFromMonth).toBeNull();
    expect(state.savingsSweepSourceAccountId).toBe("checking");
    expect(state.savingsSweepDestinationAccountId).toBe("savings");
  });

  it("turns automatic transfers on and off without clearing saved accounts", async () => {
    expect(await useFinanceStore.getState().setSavingsSweepEnabled(true)).toBe(true);
    expect(useFinanceStore.getState().savingsSweepEnabledFromMonth).toMatch(/^\d{4}-\d{2}$/);

    expect(await useFinanceStore.getState().setSavingsSweepEnabled(false)).toBe(true);
    const state = useFinanceStore.getState();
    expect(state.savingsSweepEnabledFromMonth).toBeNull();
    expect(state.savingsSweepSourceAccountId).toBe("checking");
    expect(state.savingsSweepDestinationAccountId).toBe("savings");
  });

  it("does not turn automatic transfers on without valid saved accounts", async () => {
    useFinanceStore.setState({ savingsSweepSourceAccountId: null, savingsSweepDestinationAccountId: null });

    expect(await useFinanceStore.getState().setSavingsSweepEnabled(true)).toBe(false);
    expect(useFinanceStore.getState().savingsSweepEnabledFromMonth).toBeNull();
  });

  it("does not run a scheduled sweep while the switch is off", async () => {
    const store = useFinanceStore.getState();
    const originalSweep = store.sweepBudgetToSavings;
    const sweep = jest.spyOn(store, "sweepBudgetToSavings");

    await store.runAutomations();

    expect(sweep).not.toHaveBeenCalled();
    sweep.mockRestore();
    // runAutomations replaces the state object, so restore the spy on its copy too.
    useFinanceStore.setState({ sweepBudgetToSavings: originalSweep });
  });

  it("still allows a one-time manual sweep while automatic transfers are off", async () => {
    const result = await useFinanceStore.getState().sweepBudgetToSavings(new Date("2026-07-31T12:00:00Z"));

    expect(result.success).toBe(true);
    expect(useFinanceStore.getState().savingsSweepEnabledFromMonth).toBeNull();
  });

  it("records a real transfer and never creates income or sweeps carry-forward budgets", async () => {
    const result = await useFinanceStore.getState().sweepBudgetToSavings(new Date("2026-07-31T12:00:00Z"));
    const state = useFinanceStore.getState();

    expect(result.success).toBe(true);
    expect(result.totalSwept).toBe(50);
    expect(state.accounts.find((account) => account.id === "checking")?.balance).toBe(0);
    expect(state.accounts.find((account) => account.id === "savings")?.balance).toBe(150);
    expect(state.transactions[0]).toMatchObject({
      type: "transfer",
      accountId: "checking",
      destinationAccountId: "savings",
      amount: 50,
      category: "Savings Sweep",
    });
    expect(state.transactions[0].type).not.toBe("income");
    expect(state.savingsSweeps[0].breakdown).toEqual([{ category: "Food", unspentAmount: 50 }]);
  });

  it("does not repeat a month transfer", async () => {
    await useFinanceStore.getState().sweepBudgetToSavings(new Date("2026-07-31T12:00:00Z"));
    const second = await useFinanceStore.getState().sweepBudgetToSavings(new Date("2026-07-31T12:00:00Z"));

    expect(second.success).toBe(false);
    expect(useFinanceStore.getState().transactions.filter((transaction) => transaction.category === "Savings Sweep")).toHaveLength(1);
  });

  it("records and reverses only the remaining portion of a partial sweep", async () => {
    const month = new Date("2026-07-31T12:00:00Z");
    await useFinanceStore.getState().sweepBudgetToSavings(month);
    useFinanceStore.setState(state => ({
      accounts: state.accounts.map(account => account.id === "checking" ? { ...account, balance: 25 } : account)
    }));
    const result = await useFinanceStore.getState().sweepBudgetToSavings(month);
    expect(result.totalSwept).toBe(25);
    const state = useFinanceStore.getState();
    expect(state.savingsSweeps[0].totalSwept).toBe(75);
    state.deleteTransaction(state.transactions[0].id);
    expect(useFinanceStore.getState().savingsSweeps[0].totalSwept).toBe(50);
  });

  it("rejects insufficient and same-account transfers without changing balances", async () => {
    await expect(useFinanceStore.getState().addTransfer("checking", "savings", 51)).rejects.toThrow("Insufficient balance");
    await expect(useFinanceStore.getState().addTransfer("checking", "checking", 10)).rejects.toThrow("must be different");
    expect(useFinanceStore.getState().accounts.find((account) => account.id === "checking")?.balance).toBe(50);
    expect(useFinanceStore.getState().accounts.find((account) => account.id === "savings")?.balance).toBe(100);
    expect(useFinanceStore.getState().transactions).toHaveLength(1);
  });
});
