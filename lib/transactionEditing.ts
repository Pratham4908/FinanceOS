import type { Account, Transaction } from "./types";
import { isPaymentMethodCompatibleWithAccount } from "./paymentAccounts";

export type TransactionEditInput = {
  amount: string;
  merchant: string;
  category: string;
  note: string;
  paymentMethod: string;
  date: string;
  accountId: string;
  destinationAccountId: string;
};

export type TransactionEditResult =
  | { ok: true; patch: Partial<Transaction> }
  | { ok: false; message: string };

const EDITABLE_TYPES = new Set<Transaction["type"]>([
  "expense", "income", "transfer", "refund", "fee",
]);

export function isTransactionEditable(transaction: Transaction): boolean {
  return EDITABLE_TYPES.has(transaction.type);
}

export function transactionDateInputValue(value: string): string {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "";
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function withEditedLocalDate(originalValue: string, inputValue: string): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(inputValue.trim());
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const calendarDate = new Date(year, month - 1, day);
  if (calendarDate.getFullYear() !== year || calendarDate.getMonth() !== month - 1 || calendarDate.getDate() !== day) return null;

  const original = new Date(originalValue);
  if (!Number.isFinite(original.getTime())) return null;
  original.setFullYear(year, month - 1, day);
  return original.toISOString();
}

export function buildTransactionEditPatch(
  transaction: Transaction,
  input: TransactionEditInput,
  accounts: Account[],
): TransactionEditResult {
  if (!isTransactionEditable(transaction)) {
    return { ok: false, message: "Edit this record in its Investments or Loans section." };
  }

  const amountText = input.amount.trim();
  if (!/^(?:\d+)(?:\.\d{1,2})?$/.test(amountText)) {
    return { ok: false, message: "Enter an amount with up to two decimal places." };
  }
  const amount = Number(amountText);
  if (!Number.isFinite(amount) || amount <= 0) return { ok: false, message: "Amount must be greater than zero." };

  const category = input.category.trim();
  if (!category) return { ok: false, message: "Enter a category." };
  if (category.length > 60) return { ok: false, message: "Category must be 60 characters or fewer." };

  const date = withEditedLocalDate(transaction.date, input.date);
  if (!date) return { ok: false, message: "Enter a real date in YYYY-MM-DD format." };

  const sourceAccount = accounts.find((account) => account.id === input.accountId);
  if (!sourceAccount) return { ok: false, message: "Choose an available account." };
  if (transaction.type === "expense" && input.paymentMethod.trim() && !isPaymentMethodCompatibleWithAccount(input.paymentMethod, sourceAccount)) {
    return { ok: false, message: `Choose an account that supports ${input.paymentMethod.trim()} payments.` };
  }

  const patch: Partial<Transaction> = {
    amount,
    category,
    merchant: input.merchant.trim().slice(0, 120) || undefined,
    note: input.note.trim().slice(0, 500) || undefined,
    paymentMethod: input.paymentMethod.trim().slice(0, 40) || undefined,
    date,
    accountId: sourceAccount.id,
  };

  if (transaction.type === "transfer") {
    const destinationAccount = accounts.find((account) => account.id === input.destinationAccountId);
    if (!destinationAccount) return { ok: false, message: "Choose a destination account." };
    if (destinationAccount.id === sourceAccount.id) return { ok: false, message: "Choose two different accounts for a transfer." };
    patch.destinationAccountId = destinationAccount.id;
  }

  return { ok: true, patch };
}
