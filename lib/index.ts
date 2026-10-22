/**
 * FinanceOS Core Architecture & Service Layer
 * 
 * Clean architectural export hierarchy:
 * 1. Domain Types & Models
 * 2. State Management (Zustand Store & Hydration)
 * 3. Fintech & Real Banking Ingestion (RBI AA, PAN, SMS, Statement)
 * 4. Financial Calculations & Intelligence (Net Worth, Budget, XIRR, Insights)
 * 5. Device Security & Biometric Sovereignty
 * 6. Cloud Synchronization & Auth Infrastructure
 */

// 1. Domain Types & Models
export * from "./types";
export * from "./errors";
export * from "./id";

// 2. State Management
export { useFinanceStore, setActiveUserId, getActiveUserId } from "./store";
export type { Budget, RecurringRule, Holding, FinanceState } from "./store";

// 3. Core Financial Calculations & Intelligence
export {
  formatINR,
  formatCompactINR,
  compact,
  netWorth,
  totalAssets,
  totalLiabilities,
  monthlyCashFlow,
  applyTransactionToAccounts,
} from "./finance";

export { makeSnapshot, changePct, seriesChange } from "./networth";
export type { Snapshot } from "./networth";

export { budgetStatus, spendingByCategory, budgetForecastMessage } from "./budget";
export type { Budget as MonthlyBudget, BudgetStatus } from "./budget";

export { generateInsights } from "./insights";
export type { Insight, InsightSeverity } from "./insights";

export { getGoalInsight } from "./goalInsights";
export type { GoalInsight, GoalStatus } from "./goalInsights";

export { xirr } from "./xirr";
export type { CashFlow } from "./xirr";

// 4. Fintech Ingestion & Real Banking Services (100% Zero Mock Data)
export {
  validatePAN,
  getLinkedPANData,
  saveLinkedPANData,
  unlinkPAN,
  calculateTaxMetrics,
  computeLiveLedgerMetrics,
  parseAISData,
  verifyAndSyncPAN,
} from "./panSync";
export type { TaxMetrics, AISRecord, PANVerificationData } from "./panSync";

export {
  SUPPORTED_FIPS,
  initiateAAConsent,
  authorizeAndFetchAA,
} from "./accountAggregator";
export type { DiscoveredAccount } from "./accountAggregator";

export { executeBankAutoSync } from "./bankAutoSync";
export type { SyncResult } from "./bankAutoSync";

export {
  parseBankStatement,
  importParsedStatement,
} from "./statementParser";
export type { ParsedStatementResult } from "./statementParser";

export {
  parseFinancialSMS,
  importParsedSMSAlert,
  SAMPLE_INDIAN_SMS_ALERTS,
} from "./smsTracker";
export type { ParsedSMSAlert } from "./smsTracker";

// 5. Security & Biometrics
export {
  getAuthenticationInfo,
  authenticateFinanceOS,
  biometricAvailability,
  biometricDiagnostics,
} from "./deviceSecurity";
export type { DeviceLockState, AuthenticationInfo } from "./deviceSecurity";

export {
  AUTO_LOCK_DELAY_OPTIONS,
  normalizeAutoLockDelay,
  shouldAutoLockAfterBackground,
} from "./appLock";

export { deleteFinanceAccountAndLocalData } from "./accountDeletion";

// 6. Cloud & Authentication
export { supabase, isSupabaseConfigured } from "./supabase";
export {
  signInWithEmail,
  signInWithPhone,
  sendLoginOtp,
  verifyLoginOtp,
  signUpWithEmail,
  signUpWithPhone,
  sendSignupOtp,
  sendPasswordReset,
  verifyPasswordResetWithOtp,
  signOut,
  normalizePhone,
  isValidEmail,
  isValidPhone,
  isUserNotFoundError,
  isUserAlreadyExistsError,
  formatAuthError,
} from "./auth";
