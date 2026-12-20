import { Account, Asset, FixedDeposit, Goal, Liability, Transaction } from "../types";
import { Budget } from "./types";

export const demoAccounts: Account[] = [
  { id: "a1", name: "Primary Savings", institution: "Your Bank", type: "bank", balance: 148500, connected: false },
  { id: "a2", name: "Cash", institution: "Personal", type: "cash", balance: 12000, connected: false },
  { id: "a3", name: "Credit Card", institution: "Your Bank", type: "credit_card", balance: -18000, connected: false },
];

export const demoAssets: Asset[] = [
  { id: "as1", name: "Laptop", type: "electronics", purchaseValue: 90000, currentValue: 62000 },
  { id: "as2", name: "Gold", type: "gold", purchaseValue: 50000, currentValue: 72000 },
];

export const demoLiabilities: Liability[] = [
  { id: "l1", name: "Education Loan", originalAmount: 300000, outstandingAmount: 120000 },
];

export const demoTransactions: Transaction[] = [
  { id: "t1", accountId: "a1", amount: 45000, type: "income", category: "Salary", date: new Date().toISOString(), source: "demo" },
  {
    id: "t2",
    accountId: "a1",
    amount: 450,
    type: "expense",
    category: "Food",
    merchant: "Restaurant",
    paymentMethod: "UPI",
    date: new Date().toISOString(),
    source: "demo",
  },
];

export const demoFixedDeposits: FixedDeposit[] = [
  {
    id: "fd_demo_1",
    bankName: "HDFC Bank",
    accountNumber: "FD-902188412",
    depositAmount: 100000,
    interestRate: 7.25,
    compoundingFrequency: "quarterly",
    startDate: "2026-01-15",
    tenureMonths: 12,
    maturityDate: "2027-01-15",
    maturityAmount: 107450,
    autoRenewal: true,
    payoutOption: "cumulative",
    taxSaver80C: false,
    notes: "Emergency reserve term deposit",
  },
];

export const isTestEnv = typeof process !== "undefined" && process.env?.NODE_ENV === "test";

export const defaultInitialAccounts: Account[] = isTestEnv ? demoAccounts : [];
export const defaultInitialTransactions: Transaction[] = isTestEnv ? demoTransactions : [];
export const defaultInitialAssets: Asset[] = isTestEnv ? demoAssets : [];
export const defaultInitialLiabilities: Liability[] = isTestEnv ? demoLiabilities : [];
export const defaultInitialGoals: Goal[] = isTestEnv
  ? [{ id: "g1", name: "Emergency Fund", target: 200000, current: 85000 }]
  : [];
export const defaultInitialBudgets: Budget[] = isTestEnv
  ? [
      { id: "b1", category: "Food", monthlyLimit: 8000, rollover: false },
      { id: "b2", category: "Shopping", monthlyLimit: 10000, rollover: false },
    ]
  : [];

export function isLegacyDemoAccount(a: any): boolean {
  return (
    !a ||
    a.institution === "Finance OS Demo Bank" ||
    (a.institution === "Your Bank" && (a.id === "a1" || a.id === "a3")) ||
    (a.id === "a2" && a.name === "Cash" && a.institution === "Personal") ||
    (typeof a.id === "string" &&
      (a.id.startsWith("mock_") ||
        a.id.startsWith("pan_bank_hdfc_") ||
        a.id.startsWith("pan_bank_sbi_") ||
        a.id.startsWith("pan_bank_icici_") ||
        a.id.startsWith("pan_cc_hdfc_")))
  );
}

export function isLegacyDemoTransaction(t: any): boolean {
  return (
    !t ||
    t.id === "t1" ||
    t.id === "t2" ||
    t.source === "demo" ||
    t.accountId === "a1" ||
    t.accountId === "a2" ||
    t.accountId === "a3" ||
    (typeof t.externalId === "string" && (t.externalId.startsWith("mock_") || t.externalId.startsWith("pan_tx_")))
  );
}

export function isLegacyDemoAsset(as: any): boolean {
  return (
    !as ||
    as.id === "as1" ||
    as.id === "as2" ||
    (typeof as.id === "string" && (as.id.startsWith("mock_") || as.id.startsWith("pan_fd_")))
  );
}

export function isLegacyDemoLiability(l: any): boolean {
  return (
    !l ||
    l.id === "l1" ||
    (typeof l.id === "string" && (l.id.startsWith("mock_") || l.id.startsWith("pan_loan_")))
  );
}

export function isLegacyDemoHolding(h: any): boolean {
  return !h || (typeof h.id === "string" && (h.id.startsWith("pan_eq_") || h.id.startsWith("pan_mf_")));
}
