import { Account } from "./types";

const FUNDING_ACCOUNT_TYPES = new Set<Account["type"]>(["bank", "cash", "wallet"]);

export function isSavingsAccount(account: Pick<Account, "name" | "institution">): boolean {
  const name = account.name.trim().toLowerCase();
  const institution = account.institution.trim().toLowerCase();
  return name.includes("saving") || name.includes("vault") || institution.includes("saving");
}

export function getSavingsAccounts(accounts: Account[]): Account[] {
  return accounts.filter(isSavingsAccount);
}

export function getSavingsFundingAccounts(accounts: Account[], savingsAccounts: Account[]): Account[] {
  const savingsIds = new Set(savingsAccounts.map((account) => account.id));
  return accounts.filter((account) => FUNDING_ACCOUNT_TYPES.has(account.type) && !savingsIds.has(account.id));
}
