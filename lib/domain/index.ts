/**
 * Canonical Architectural Barrel for FinanceOS Domain Modules.
 *
 * Groups the library into clear, decoupled layers while preserving direct
 * module imports (`@/lib/<module>`) across screens, services, and Jest tests.
 */

// 1. State & Types
export * from "../types";
export { useFinanceStore, getActiveUserId, setActiveUserId, persistCurrentStoreState } from "../store";
export type {
  Budget,
  FinanceState,
  FullFinancialSyncResult,
  Holding,
  RecurringRule,
  State,
} from "../store";

// 2. Core Financial Calculation Engine
export * from "../finance";
export * from "../budget";
export * from "../networth";
export * from "../investmentLedger";
export * from "../fixedDeposits";
export * from "../billSplitter";
export * from "../reports";
export * from "../xirr";

// 3. Security, Storage & Identity
export * from "../secureLedgerStorage";
export * from "../privateStorage";
export * from "../pinLock";
export * from "../appLock";
export * from "../auth";

// 4. Sync, Cloud & Background Execution
export * from "../sync";
export * from "../syncEngine";
export * from "../syncQueue";
export * from "../reconcile";
export * from "../realtime";

// 5. Ingestion, SMS & Voice Automation
export * from "../smsTracker";
export * from "../smsAutoSync";
export * from "../smsSenderRules";
export * from "../voiceParser";
export * from "../voiceCommands";
export * from "../voiceSmsReconciler";
export * from "../merchantIcons";

// 6. Wealth Advisor
export * from "../advisorConfig";
export * from "../advisorService";
