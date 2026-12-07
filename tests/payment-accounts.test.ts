import { Account } from "@/lib/types";
import {
  isPaymentMethodCompatibleWithAccount,
  suggestAccountForPaymentMethod,
} from "@/lib/paymentAccounts";

const accounts: Account[] = [
  { id: "cash", name: "Cash", institution: "Wallet", type: "cash", balance: 500, connected: false },
  { id: "wallet", name: "Phone wallet", institution: "PhonePe", type: "wallet", balance: 250, connected: false },
  { id: "bank", name: "Savings bank", institution: "Bank", type: "bank", balance: 10000, connected: true },
  { id: "card", name: "Credit card", institution: "Bank", type: "credit_card", balance: -1000, connected: true },
];

describe("payment method account selection", () => {
  it("routes UPI to a bank account instead of the first cash or wallet account", () => {
    expect(suggestAccountForPaymentMethod(accounts, "UPI")).toBe("bank");
    expect(isPaymentMethodCompatibleWithAccount("UPI", accounts[0])).toBe(false);
    expect(isPaymentMethodCompatibleWithAccount("UPI", accounts[2])).toBe(true);
  });

  it("uses a wallet only when no bank account exists for UPI", () => {
    expect(suggestAccountForPaymentMethod(accounts.slice(0, 2), "UPI")).toBe("wallet");
    expect(suggestAccountForPaymentMethod([accounts[0]], "UPI")).toBeNull();
  });

  it("matches cash, card, and bank transfer methods to compatible account types", () => {
    expect(suggestAccountForPaymentMethod(accounts, "Cash")).toBe("cash");
    expect(suggestAccountForPaymentMethod(accounts, "Credit Card")).toBe("card");
    expect(suggestAccountForPaymentMethod(accounts, "IMPS")).toBe("bank");
  });
});
