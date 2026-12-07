import { Account } from "@/lib/types";

const ACCOUNT_TYPES_BY_METHOD: Record<string, Account["type"][]> = {
  upi: ["bank", "wallet"],
  "debit card": ["bank"],
  "credit card": ["credit_card"],
  cash: ["cash"],
  "neft / netbanking": ["bank"],
  imps: ["bank"],
  "auto-debit / nach": ["bank"],
};

export function allowedAccountTypesForPaymentMethod(method: string): Account["type"][] | null {
  return ACCOUNT_TYPES_BY_METHOD[method.trim().toLowerCase()] ?? null;
}

export function suggestAccountForPaymentMethod(
  accounts: Account[],
  method: string,
): string | null {
  const allowedTypes = allowedAccountTypesForPaymentMethod(method);
  if (!allowedTypes) return accounts[0]?.id ?? null;
  for (const type of allowedTypes) {
    const matchingAccount = accounts.find((account) => account.type === type);
    if (matchingAccount) return matchingAccount.id;
  }
  return null;
}

export function isPaymentMethodCompatibleWithAccount(method: string, account?: Account): boolean {
  if (!account) return false;
  const allowedTypes = allowedAccountTypesForPaymentMethod(method);
  return !allowedTypes || allowedTypes.includes(account.type);
}
