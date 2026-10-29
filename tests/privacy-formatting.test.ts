import {
  formatCurrency,
  formatLakhCrore,
  formatDateIndian,
  monthlyCashFlow,
  applyTransactionToAccounts,
} from "../lib/finance";
import { Account, Transaction } from "../lib/types";

describe("Privacy & Trustworthy Formatting", () => {
  test("formatCurrency masks value when hide is true", () => {
    expect(formatCurrency(125000, true)).toBe("₹ ••••••");
    expect(formatCurrency(0, true)).toBe("₹ ••••••");
  });

  test("formatCurrency renders standard INR currency when hide is false", () => {
    const formatted = formatCurrency(125000, false);
    expect(formatted).toContain("1,25,000");
  });

  test("formatLakhCrore masks value when hide is true", () => {
    expect(formatLakhCrore(5000000, true)).toBe("₹ ••••••");
  });

  test("formatLakhCrore formats in Indian compact notation", () => {
    expect(formatLakhCrore(15000000, false)).toBe("₹1.50Cr");
    expect(formatLakhCrore(450000, false)).toBe("₹4.50L");
    expect(formatLakhCrore(15000, false)).toBe("₹15.0K");
  });

  test("formatDateIndian formats correctly", () => {
    const date = new Date("2026-10-29T12:00:00.000Z");
    const result = formatDateIndian(date);
    expect(result).toContain("Oct");
    expect(result).toContain("2026");
  });

  test("neutral transfers do not inflate income or expense totals", () => {
    const txs: Transaction[] = [
      {
        id: "t1",
        accountId: "a1",
        amount: 50000,
        type: "income",
        category: "Salary",
        date: "2026-10-01T00:00:00.000Z",
        source: "manual",
      },
      {
        id: "t2",
        accountId: "a1",
        destinationAccountId: "a2",
        amount: 20000,
        type: "transfer",
        category: "Transfer",
        date: "2026-10-05T00:00:00.000Z",
        source: "manual",
      },
      {
        id: "t3",
        accountId: "a1",
        amount: 5000,
        type: "expense",
        category: "Food",
        date: "2026-10-10T00:00:00.000Z",
        source: "manual",
      },
    ];

    const cf = monthlyCashFlow(txs, new Date("2026-10-15T00:00:00.000Z"));
    // Income should be exactly 50000, not 70000
    expect(cf.income).toBe(50000);
    // Expenses should be exactly 5000, not 25000
    expect(cf.expenses).toBe(5000);
  });

  test("applyTransactionToAccounts properly adjusts both accounts for transfers", () => {
    const accounts: Account[] = [
      { id: "a1", name: "HDFC Checking", institution: "HDFC", balance: 50000, type: "bank", connected: true },
      { id: "a2", name: "SBI Savings", institution: "SBI", balance: 10000, type: "bank", connected: true },
    ];

    const transferTx: Transaction = {
      id: "t-transfer",
      accountId: "a1",
      destinationAccountId: "a2",
      amount: 15000,
      type: "transfer",
      category: "Transfer",
      date: new Date().toISOString(),
      source: "manual",
    };

    const updated = applyTransactionToAccounts(accounts, transferTx);
    const a1 = updated.find((a) => a.id === "a1");
    const a2 = updated.find((a) => a.id === "a2");

    expect(a1?.balance).toBe(35000);
    expect(a2?.balance).toBe(25000);
  });
});
