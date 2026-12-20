import { ThemeMode } from "@/constants/theme";
import { AlertItem } from "../alerts";
import { FinanceDocument } from "../documents";
import { InvestmentTxn } from "../investmentLedger";
import { Snapshot } from "../networth";
import { Account, Asset, FixedDeposit, Goal, Liability, MonthlySavingsSweep, Transaction } from "../types";

export type Budget = {
  id: string;
  category: string;
  monthlyLimit: number;
  rollover: boolean;
  unusedAction?: "carry_over" | "transfer_to_savings";
};

export type RecurringRule = {
  id: string;
  name: string;
  accountId: string;
  amount: number;
  type: "income" | "expense";
  category: string;
  merchant?: string;
  frequency: "weekly" | "monthly" | "yearly";
  nextRun: string;
  active: boolean;
};

export type Holding = {
  id: string;
  symbol: string;
  name: string;
  quantity: number;
  averageCost: number;
  currentPrice: number;
  assetClass: "equity" | "mutual_fund" | "etf" | "bond" | "gold" | "crypto" | "other";
  currency: string;
};

export type FullFinancialSyncResult = {
  success: boolean;
  timestamp?: string;
  accountsSynced?: number;
  message: string;
};

export type State = {
  accounts: Account[];
  archivedAccounts: Account[];
  transactions: Transaction[];
  assets: Asset[];
  liabilities: Liability[];
  goals: Goal[];
  budgets: Budget[];
  snapshots: Snapshot[];
  holdings: Holding[];
  recurring: RecurringRule[];
  investmentTransactions: InvestmentTxn[];
  documents: FinanceDocument[];
  alerts: AlertItem[];
  hydrated: boolean;
  fixedDeposits: FixedDeposit[];
  savingsSweeps: MonthlySavingsSweep[];
  savingsSweepSourceAccountId: string | null;
  savingsSweepDestinationAccountId: string | null;
  savingsSweepEnabledFromMonth: string | null;
  themeMode: ThemeMode;
  hideBalances: boolean;
  hiddenAccountBalanceIds: string[];
  toggleHideBalances: () => void;
  setHideBalances: (hide: boolean) => void;
  setAccountBalanceHidden: (accountId: string, hidden: boolean) => void;
  hasCompletedOnboarding: boolean;
  completeOnboarding: () => Promise<void>;
  resetOnboarding: () => Promise<void>;
  loadDemoSandboxData: () => Promise<void>;
  setThemeMode: (mode: ThemeMode) => Promise<void>;
  isPremium: boolean;
  subscriptionTier: "free" | "pro" | "elite";
  subscriptionExpiry: string | null;
  upgradeSubscription: (tier: "pro" | "elite", durationMonths?: number) => Promise<void>;
  restorePurchases: () => Promise<boolean>;
  lastAutoSyncTime: string | null;
  isAutoSyncing: boolean;
  triggerFullFinancialSync: () => Promise<FullFinancialSyncResult>;
  hydrate: (userId?: string) => Promise<void>;
  syncFromCloud: (cloud: any) => Promise<boolean>;
  addTransaction: (t: Transaction) => Promise<boolean>;
  updateTransaction: (id: string, p: Partial<Transaction>) => void;
  deleteTransaction: (id: string) => void;
  refreshTransactions: () => Promise<void>;
  refreshAccounts: () => Promise<void>;
  addAccount: (a: Account) => void;
  updateAccount: (id: string, p: Partial<Account>) => void;
  deleteAccount: (id: string) => boolean;
  archiveAccount: (id: string) => boolean;
  restoreAccount: (id: string) => boolean;
  addAsset: (a: Asset) => void;
  updateAsset: (id: string, p: Partial<Asset>) => void;
  deleteAsset: (id: string) => void;
  addLiability: (a: Liability) => void;
  updateLiability: (id: string, p: Partial<Liability>) => void;
  deleteLiability: (id: string) => void;
  addGoal: (a: Goal) => void;
  updateGoal: (id: string, p: Partial<Goal>) => void;
  deleteGoal: (id: string) => void;
  refreshGoals: () => Promise<void>;
  addBudget: (b: Budget) => void;
  updateBudget: (id: string, p: Partial<Budget>) => void;
  deleteBudget: (id: string) => void;
  addHolding: (h: Holding) => void;
  updateHolding: (id: string, p: Partial<Holding>) => void;
  deleteHolding: (id: string) => void;
  addFixedDeposit: (fd: FixedDeposit) => void;
  updateFixedDeposit: (id: string, p: Partial<FixedDeposit>) => void;
  deleteFixedDeposit: (id: string) => void;
  setSavingsSweepAccounts: (sourceAccountId: string | null, destinationAccountId: string | null) => Promise<void>;
  setSavingsSweepEnabled: (enabled: boolean) => Promise<boolean>;
  sweepBudgetToSavings: (
    monthDate?: Date,
    targetAccountId?: string,
    sourceAccountId?: string
  ) => Promise<{ success: boolean; totalSwept: number; count: number; message: string }>;
  addSnapshot: (s: Snapshot) => void;
  exportJSON: () => string;
  exportCSV: () => string;
  addDocument: (d: FinanceDocument) => void;
  updateDocument: (id: string, p: Partial<FinanceDocument>) => void;
  deleteDocument: (id: string) => void;
  addRecurring: (r: RecurringRule) => void;
  updateRecurring: (id: string, p: Partial<RecurringRule>) => void;
  deleteRecurring: (id: string) => void;
  addInvestmentTransaction: (t: InvestmentTxn) => void;
  updateInvestmentTransaction: (id: string, p: Partial<InvestmentTxn>) => void;
  deleteInvestmentTransaction: (id: string) => void;
  markAlertRead: (id: string) => void;
  refreshAlerts: () => Promise<void>;
  runAutomations: () => Promise<void>;
  importTransactions: (rows: Partial<Transaction>[]) => number;
  importBackup: (data: any) => boolean;
  addIncome: (id: string, n: number, c: string, m?: string, p?: string) => Promise<void>;
  addExpense: (id: string, n: number, c: string, m?: string, p?: string) => Promise<void>;
  addTransfer: (from: string, to: string, n: number, note?: string) => Promise<void>;
  payLiability: (liabilityId: string, accountId: string, amount: number) => void;
  clearUserData: () => void;
};

export type FinanceState = State;
