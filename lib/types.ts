export type AccountType = "bank" | "cash" | "credit_card" | "wallet" | "investment";
export type TransactionType = "income" | "expense" | "transfer" | "investment_buy" | "investment_sell" | "refund" | "fee" | "liability_payment";
export type AssetType = "financial" | "property" | "vehicle" | "electronics" | "gold" | "digital" | "other";

export type Account = {
  id: string;
  name: string;
  institution: string;
  accountNumber?: string;
  type: AccountType;
  balance: number;
  currency?: string;
  connected: boolean;
  archived?: boolean;
  lastSyncedAt?: string;
  clientVersion?: number;
  updatedAt?: string;
  isDeleted?: boolean;
  deletedAt?: string;
};

export type Transaction = {
  id: string;
  accountId: string;
  destinationAccountId?: string;
  amount: number;
  currency?: string;
  type: TransactionType;
  category: string;
  subcategory?: string;
  merchant?: string;
  note?: string;
  receiptUri?: string;
  tags?: string[];
  paymentMethod?: string;
  date: string;
  source: "manual" | "sync" | "voice" | "demo" | "recurring";
  externalId?: string;
  clientVersion?: number;
  updatedAt?: string;
  isDeleted?: boolean;
  deletedAt?: string;
};

export type Asset = {
  id: string;
  name: string;
  type: AssetType;
  purchaseValue: number;
  currentValue: number;
  purchaseDate?: string;
};

export type Liability = {
  id: string;
  name: string;
  originalAmount: number;
  outstandingAmount: number;
};

export type Goal = {
  id: string;
  name: string;
  target: number;
  current: number;
  deadline?: string;
};

export type FixedDeposit = {
  id: string;
  bankName: string;
  accountNumber?: string;
  depositAmount: number;
  interestRate: number; // Annual % rate e.g. 7.25
  compoundingFrequency: "quarterly" | "monthly" | "cumulative" | "annual";
  startDate: string; // YYYY-MM-DD
  tenureMonths: number;
  maturityDate: string; // YYYY-MM-DD
  maturityAmount: number;
  periodicPayoutAmount?: number;
  autoRenewal: boolean;
  payoutOption: "cumulative" | "monthly_payout" | "quarterly_payout";
  taxSaver80C?: boolean;
  notes?: string;
};

export type MonthlySavingsSweep = {
  id: string;
  month: string; // YYYY-MM
  sweptAt: string; // ISO date
  totalSwept: number;
  breakdown: { category: string; unspentAmount: number }[];
  destinationAccountId: string;
};
