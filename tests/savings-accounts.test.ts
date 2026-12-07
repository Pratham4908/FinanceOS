import { describe, expect, it } from "@jest/globals";
import { getSavingsAccounts, getSavingsFundingAccounts, isSavingsAccount } from "../lib/savings";
import { Account } from "../lib/types";

const account = (id: string, name: string, type: Account["type"] = "bank", institution = "Bank") => ({
  id,
  name,
  type,
  institution,
  balance: 100,
  connected: false,
});

describe("Savings account classification", () => {
  it("recognizes singular and plural Saving names and vaults", () => {
    expect(isSavingsAccount(account("a", "Saving"))).toBe(true);
    expect(isSavingsAccount(account("b", "Emergency Savings"))).toBe(true);
    expect(isSavingsAccount(account("c", "Rainy Day Vault"))).toBe(true);
  });

  it("recognizes a Savings institution and ignores regular accounts", () => {
    expect(isSavingsAccount(account("a", "Everyday", "bank", "Personal Savings"))).toBe(true);
    expect(isSavingsAccount(account("b", "Salary", "bank", "State Bank of India"))).toBe(false);
  });

  it("lists savings balances and keeps savings accounts out of funding choices", () => {
    const accounts = [
      account("funding", "Salary", "bank"),
      account("savings", "Saving"),
      account("cash", "Wallet", "cash"),
      account("investment", "Mutual Fund", "investment"),
    ];
    const savings = getSavingsAccounts(accounts);
    expect(savings.map((item) => item.id)).toEqual(["savings"]);
    expect(getSavingsFundingAccounts(accounts, savings).map((item) => item.id)).toEqual(["funding", "cash"]);
  });
});
