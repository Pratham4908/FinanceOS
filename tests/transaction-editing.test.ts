import { Account, Transaction } from "../lib/types";
import {
  buildTransactionEditPatch,
  isTransactionEditable,
  transactionDateInputValue,
} from "../lib/transactionEditing";

const accounts: Account[] = [
  { id: "bank", name: "Bank", institution: "Bank Co", type: "bank", balance: 1000, connected: false },
  { id: "cash", name: "Cash", institution: "Personal", type: "cash", balance: 100, connected: false },
  { id: "wallet", name: "Wallet", institution: "Personal", type: "wallet", balance: 200, connected: false },
];

const tx = (overrides: Partial<Transaction> = {}): Transaction => ({
  id: "tx-1",
  accountId: "bank",
  amount: 120,
  type: "expense",
  category: "Food",
  merchant: "Cafe",
  paymentMethod: "UPI",
  date: "2026-10-01T14:30:00.000Z",
  source: "manual",
  ...overrides,
});

const validInput = (overrides: Partial<Parameters<typeof buildTransactionEditPatch>[1]> = {}) => ({
  amount: "75.50",
  merchant: "Coffee shop",
  category: "Food",
  note: "Team lunch",
  paymentMethod: "UPI",
  date: "2026-10-02",
  accountId: "bank",
  destinationAccountId: "cash",
  ...overrides,
});

describe("transaction editing validation", () => {
  it("builds a safe edit patch while preserving the original transaction type", () => {
    const result = buildTransactionEditPatch(tx(), validInput(), accounts);

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.patch).toMatchObject({
      amount: 75.5,
      merchant: "Coffee shop",
      category: "Food",
      note: "Team lunch",
      paymentMethod: "UPI",
      accountId: "bank",
    });
    expect(result.patch.type).toBeUndefined();
    expect(transactionDateInputValue(result.patch.date!)).toBe("2026-10-02");
  });

  it("rejects invalid amounts, dates, categories, and missing accounts", () => {
    for (const input of [
      validInput({ amount: "0" }),
      validInput({ amount: "12.345" }),
      validInput({ date: "2026-02-30" }),
      validInput({ category: " " }),
      validInput({ accountId: "missing" }),
    ]) {
      expect(buildTransactionEditPatch(tx(), input, accounts).ok).toBe(false);
    }
  });

  it("requires an expense account compatible with the selected payment method", () => {
    const result = buildTransactionEditPatch(tx(), validInput({ accountId: "cash" }), accounts);
    expect(result).toMatchObject({ ok: false, message: "Choose an account that supports UPI payments." });
  });

  it("requires a transfer to use two valid, different active accounts", () => {
    const transfer = tx({ type: "transfer", destinationAccountId: "cash", paymentMethod: undefined });

    expect(buildTransactionEditPatch(transfer, validInput({ destinationAccountId: "bank" }), accounts).ok).toBe(false);
    expect(buildTransactionEditPatch(transfer, validInput({ destinationAccountId: "missing" }), accounts).ok).toBe(false);
    expect(buildTransactionEditPatch(transfer, validInput({ destinationAccountId: "wallet" }), accounts).ok).toBe(true);
  });

  it("leaves linked investment and liability records to their own sections", () => {
    const investmentBuy = tx({ type: "investment_buy" });
    const liabilityPayment = tx({ type: "liability_payment" });
    expect(isTransactionEditable(investmentBuy)).toBe(false);
    expect(isTransactionEditable(liabilityPayment)).toBe(false);
    expect(buildTransactionEditPatch(investmentBuy, validInput(), accounts).ok).toBe(false);
  });
});
